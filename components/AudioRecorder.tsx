import React, { useState, useRef, useCallback } from 'react';
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality, Blob } from '@google/genai';
import { transcribeAudioFile } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';

// Helper functions for audio encoding
function encode(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

function createBlob(data: Float32Array): Blob {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
        int16[i] = data[i] * 32768;
    }
    return {
        data: encode(new Uint8Array(int16.buffer)),
        mimeType: 'audio/pcm;rate=16000',
    };
}

interface AudioRecorderProps {
  onTranscriptionUpdate: (transcription: string) => void;
  onTranscriptionComplete: (transcription: string) => void;
  disabled: boolean;
}

const AudioRecorder: React.FC<AudioRecorderProps> = ({ onTranscriptionUpdate, onTranscriptionComplete, disabled }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const transcriptionRef = useRef<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const stopRecording = useCallback(() => {
    setIsRecording(false);
    
    if (sessionPromiseRef.current) {
        sessionPromiseRef.current.then(session => session.close());
        sessionPromiseRef.current = null;
    }

    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    if (mediaStreamSourceRef.current) {
        mediaStreamSourceRef.current.disconnect();
        mediaStreamSourceRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
    }
    
    onTranscriptionComplete(transcriptionRef.current);

  }, [onTranscriptionComplete]);

  const startRecording = async () => {
    setIsRecording(true);
    setError(null);
    transcriptionRef.current = '';
    onTranscriptionUpdate('');
    
    try {
      if (!process.env.API_KEY) throw new Error("API Key not found");
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            console.log("Gemini Live session opened.");
          },
          onmessage: (message: LiveServerMessage) => {
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              transcriptionRef.current += text;
              onTranscriptionUpdate(transcriptionRef.current);
            }
            if (message.serverContent?.turnComplete) {
              onTranscriptionComplete(transcriptionRef.current);
            }
          },
          onerror: (e: ErrorEvent) => {
            console.error('Gemini Live error:', e);
            setError('An error occurred with the transcription service.');
            stopRecording();
          },
          onclose: (e: CloseEvent) => {
            console.log("Gemini Live session closed.");
          },
        },
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
        },
      });

      // Fix: Cast window to 'any' to access vendor-prefixed 'webkitAudioContext' without a TypeScript error.
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      mediaStreamSourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
      scriptProcessorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
      
      scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
        const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
        const pcmBlob = createBlob(inputData);
        if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then((session) => {
              session.sendRealtimeInput({ media: pcmBlob });
            });
        }
      };

      mediaStreamSourceRef.current.connect(scriptProcessorRef.current);
      scriptProcessorRef.current.connect(audioContextRef.current.destination);

    } catch (err) {
      console.error("Failed to start recording:", err);
      setError("Could not access microphone. Please check permissions.");
      setIsRecording(false);
    }
  };

  const handleMicClick = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files || event.target.files.length === 0) {
      return;
    }
    const file = event.target.files[0];
    
    setIsUploading(true);
    setError(null);
    onTranscriptionUpdate('Transcribing audio file...');

    try {
        const reader = new FileReader();
        const fileReadPromise = new Promise<string>((resolve, reject) => {
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => reject(new Error("Failed to read the audio file."));
            reader.readAsDataURL(file);
        });
        
        const dataUrl = await fileReadPromise;
        const base64Data = dataUrl.split(',')[1];
        
        const transcription = await transcribeAudioFile(base64Data, file.type);
        onTranscriptionComplete(transcription);
    } catch (err: any) {
        console.error("Transcription failed:", err);
        setError(err.message || "Failed to transcribe the audio file.");
        onTranscriptionComplete('');
    } finally {
        setIsUploading(false);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    }
  };

  const isBusy = disabled || isRecording || isUploading;

  return (
    <div className="flex flex-col items-center space-y-2">
      <button
        type="button"
        onClick={handleMicClick}
        disabled={isBusy}
        className={`p-3 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 ${
          isRecording 
          ? 'bg-red-600 hover:bg-red-700 focus:ring-red-500' 
          : 'bg-indigo-600 hover:bg-indigo-700 focus:ring-indigo-500'
        } ${isBusy && !isRecording ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 text-white ${isRecording ? 'animate-pulse' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-14 0m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
        </svg>
      </button>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="audio/*"
        className="hidden"
        disabled={isBusy}
      />
      <button
        type="button"
        onClick={handleUploadClick}
        disabled={isBusy}
        className={`p-3 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 bg-indigo-600 hover:bg-indigo-700 focus:ring-indigo-500 ${isBusy ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {isUploading ? (
          <LoadingSpinner className="h-6 w-6 text-white" />
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
        )}
      </button>
      
      {error && <p className="text-red-500 text-sm mt-2 max-w-[150px] text-center">{error}</p>}
    </div>
  );
};

export default AudioRecorder;