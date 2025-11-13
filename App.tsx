import React, { useState } from 'react';
import { Tone, Platform, GeneratedContent, AspectRatio, OutputType, GeneratedScriptContent } from './types';
import { generateSocialPosts, generateImage, generateScript } from './services/geminiService';
import PostCard from './components/PostCard';
import LoadingSpinner from './components/LoadingSpinner';
import ScriptCard from './components/ScriptCard';
import AudioRecorder from './components/AudioRecorder';

const App: React.FC = () => {
  const [idea, setIdea] = useState('');
  const [tone, setTone] = useState<Tone>(Tone.Professional);
  const [outputType, setOutputType] = useState<OutputType>(OutputType.SocialPosts);
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent[]>([]);
  const [generatedScript, setGeneratedScript] = useState<GeneratedScriptContent | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!idea.trim()) {
      setError('Please enter an idea first.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setGeneratedContent([]);
    setGeneratedScript(null);

    try {
      if (outputType === OutputType.SocialPosts) {
        const posts = await generateSocialPosts(idea, tone);

        const contentPromises = [
          { platform: Platform.LinkedIn, post: posts.linkedin, aspectRatio: '4:3' as AspectRatio },
          { platform: Platform.Twitter, post: posts.twitter, aspectRatio: '16:9' as AspectRatio },
          { platform: Platform.Instagram, post: posts.instagram, aspectRatio: '3:4' as AspectRatio },
        ].map(async ({ platform, post, aspectRatio }) => {
          const imageUrl = await generateImage(post.imagePrompt, aspectRatio);
          return {
            platform,
            text: post.text,
            imageUrl,
          };
        });

        const results = await Promise.all(contentPromises);
        setGeneratedContent(results);
      } else { // Script generation
        const script = await generateScript(idea, tone);
        const imageUrl = await generateImage(script.imagePrompt, '16:9');
        setGeneratedScript({
          title: script.title,
          scriptContent: script.scriptContent,
          imageUrl,
        });
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred. Please try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTranscriptionUpdate = (transcription: string) => {
    setIdea(transcription);
  };

  const handleTranscriptionComplete = (transcription: string) => {
    setIdea(transcription);
  };

  const generateButtonText = outputType === OutputType.SocialPosts ? '✨ Generate Posts' : '✨ Generate Script';
  const loadingText = outputType === OutputType.SocialPosts ? 'Crafting your posts and images...' : 'Writing your script and creating a title card...';

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
            Cross-Platform Content Catalyst
          </h1>
          <p className="mt-2 text-lg text-gray-400">
            Your AI-powered social media content creation engine.
          </p>
        </header>

        <main>
          <div className="bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl shadow-2xl border border-gray-700 mb-8">
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                1. Choose your content type
              </label>
              <div className="flex bg-gray-900 rounded-lg p-1 border border-gray-700">
                {Object.values(OutputType).map((type) => (
                  <button
                    key={type}
                    onClick={() => setOutputType(type)}
                    disabled={isLoading}
                    className={`w-1/2 py-2 rounded-md text-sm font-semibold transition-colors focus:outline-none ${
                      outputType === type
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-gray-400 hover:bg-gray-700/50'
                    } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              <div className="md:col-span-2">
                <label htmlFor="idea" className="block text-sm font-medium text-gray-300 mb-2">
                  2. Enter your content idea
                </label>
                <div className="flex items-start space-x-2">
                    <textarea
                        id="idea"
                        rows={4}
                        className="flex-grow bg-gray-900 border border-gray-600 rounded-lg p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                        placeholder="e.g., 'A short film about a robot who learns to paint...' or click the mic to speak."
                        value={idea}
                        onChange={(e) => setIdea(e.target.value)}
                        disabled={isLoading}
                    />
                    <AudioRecorder 
                        onTranscriptionUpdate={handleTranscriptionUpdate}
                        onTranscriptionComplete={handleTranscriptionComplete}
                        disabled={isLoading}
                    />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  3. Select a tone
                </label>
                <div className="flex flex-col space-y-2">
                  {Object.values(Tone).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTone(t)}
                      disabled={isLoading}
                      className={`px-4 py-2 rounded-lg text-left transition-colors text-white ${
                        tone === t
                          ? 'bg-indigo-600 font-bold'
                          : 'bg-gray-700 hover:bg-gray-600'
                      } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-6 flex flex-col items-center">
              <button
                onClick={handleGenerate}
                disabled={isLoading}
                className="w-full md:w-auto px-12 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold rounded-lg shadow-lg hover:scale-105 transform transition-transform duration-200 disabled:opacity-50 disabled:cursor-wait disabled:scale-100"
              >
                {isLoading ? 'Generating Magic...' : generateButtonText}
              </button>
              {error && <p className="text-red-400 mt-4 text-center">{error}</p>}
            </div>
          </div>

          {isLoading && (
            <div className="flex flex-col items-center justify-center p-8">
                <LoadingSpinner />
                <p className="mt-4 text-lg text-gray-400">{loadingText}</p>
            </div>
          )}

          {generatedContent.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {generatedContent.map((content) => (
                <PostCard key={content.platform} content={content} />
              ))}
            </div>
          )}
          
          {generatedScript && (
             <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <ScriptCard content={generatedScript} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;