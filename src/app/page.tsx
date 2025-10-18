'use client';

import { useBackgroundRemoval } from '@/hooks/BackgroundRemove';
import React, { useState, useRef } from 'react';


const SimpleBackgroundRemoval: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<string>('');
  const [processedImage, setProcessedImage] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    removeBackground,
    isModelLoading,
    isProcessing,
    error,
    modelReady
  } = useBackgroundRemoval();

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Show original image preview
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setOriginalImage(e.target.result as string);
      }
    };
    reader.readAsDataURL(file);

    // Process the image
    const result = await removeBackground(file);
    if (result) {
      setProcessedImage(result);
    }
  };

  const downloadImage = () => {
    if (processedImage) {
      const link = document.createElement('a');
      link.href = processedImage;
      link.download = 'background-removed.png';
      link.click();
    }
  };

  const resetImages = () => {
    setOriginalImage('');
    setProcessedImage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-center mb-8">
        AI Background Removal v2
      </h1>

      {/* Status */}
      <div className="text-center mb-6">
        {isModelLoading && (
          <div className="inline-flex items-center px-4 py-2 bg-blue-100 text-blue-800 rounded-full">
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Loading AI Model...
          </div>
        )}
        
        {isProcessing && (
          <div className="inline-flex items-center px-4 py-2 bg-orange-100 text-orange-800 rounded-full">
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Processing Image...
          </div>
        )}
        
        {modelReady && !isProcessing && (
          <div className="inline-flex items-center px-4 py-2 bg-green-100 text-green-800 rounded-full">
            ✓ Ready to Process Images
          </div>
        )}
        
        {error && (
          <div className="inline-flex items-center px-4 py-2 bg-red-100 text-red-800 rounded-full">
            ⚠ {error}
          </div>
        )}
      </div>

      {/* Upload Section */}
      <div className="text-center mb-8">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          disabled={!modelReady || isProcessing}
          className="hidden"
        />
        
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={!modelReady || isProcessing}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isProcessing ? 'Processing...' : 'Upload Image'}
        </button>
        
        {(originalImage || processedImage) && (
          <button
            onClick={resetImages}
            className="ml-4 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {/* Image Comparison */}
      {originalImage && (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Original Image */}
          <div className="bg-white rounded-lg shadow-md p-4">
            <h3 className="text-lg font-semibold mb-4 text-center">Original</h3>
            <div className="bg-gray-100 rounded-lg overflow-hidden">
              <img
                src={originalImage}
                alt="Original"
                className="w-full h-auto max-h-96 object-contain mx-auto"
              />
            </div>
          </div>

          {/* Processed Image */}
          <div className="bg-white rounded-lg shadow-md p-4">
            <h3 className="text-lg font-semibold mb-4 text-center">Background Removed</h3>
            <div 
              className="rounded-lg overflow-hidden"
              style={{
                backgroundImage: `url("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAGUExURb+/v////5nD/3QAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAAUSURBVBjTYwABQSCglEENMxgYGAAynwRB8BEAgQAAAABJRU5ErkJggg==")`,
                backgroundSize: '20px 20px'
              }}
            >
              {processedImage ? (
                <img
                  src={processedImage}
                  alt="Background Removed"
                  className="w-full h-auto max-h-96 object-contain mx-auto"
                />
              ) : (
                <div className="w-full h-96 flex items-center justify-center text-gray-500">
                  {isProcessing ? 'Processing...' : 'Upload an image to see results'}
                </div>
              )}
            </div>
            
            {processedImage && (
              <div className="mt-4 text-center">
                <button
                  onClick={downloadImage}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Download Result
                </button>
              </div>
            )}

            {/* {processedImage && (
              <div className="mt-4 text-center">
                {processedImage}
              </div>
            )} */}


          </div>
        </div>
      )}

    </div>
  );
};

export default SimpleBackgroundRemoval;