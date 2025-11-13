import React, { useState } from 'react';
import { GeneratedScriptContent } from '../types';

interface ScriptCardProps {
  content: GeneratedScriptContent;
}

const ScriptCard: React.FC<ScriptCardProps> = ({ content }) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = () => {
    const textToCopy = `Title: ${content.title}\n\n${content.scriptContent}`;
    navigator.clipboard.writeText(textToCopy).then(() => {
      setIsCopied(true);
      setTimeout(() => {
        setIsCopied(false);
      }, 2000);
    }).catch(err => {
      console.error('Failed to copy script: ', err);
      alert('Failed to copy script.');
    });
  };

  return (
    <div className="bg-gray-800 rounded-xl shadow-lg overflow-hidden col-span-1 lg:col-span-3 transform hover:scale-105 transition-transform duration-300 ease-in-out">
      <div className="p-6">
        <h3 className="text-3xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500 mb-4">{content.title}</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          <div className="md:col-span-1">
            <label className="block text-sm font-medium text-gray-400 mb-2">Title Card</label>
            {content.imageUrl ? (
              <img 
                src={content.imageUrl} 
                alt={`Generated for ${content.title}`} 
                className="rounded-lg object-cover w-full"
              />
            ) : (
              <div className="w-full h-64 bg-gray-700 rounded-lg flex items-center justify-center">
                <p className="text-gray-500">Image loading...</p>
              </div>
            )}
          </div>
          <div className="md:col-span-2 bg-gray-900/50 p-4 rounded-lg border border-gray-700 max-h-96 overflow-y-auto">
             <p className="text-gray-300 whitespace-pre-wrap font-mono">{content.scriptContent}</p>
          </div>
        </div>
      </div>
      <div className="p-6 pt-2">
        <button
          onClick={handleCopy}
          className={`w-full md:w-1/2 mx-auto flex items-center justify-center space-x-2 px-4 py-2 rounded-lg font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 ${
            isCopied
              ? 'bg-green-600 text-white focus:ring-green-500'
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600 focus:ring-indigo-500'
          }`}
        >
          {isCopied ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          )}
          <span>{isCopied ? 'Copied!' : 'Copy Script'}</span>
        </button>
      </div>
    </div>
  );
};

export default ScriptCard;