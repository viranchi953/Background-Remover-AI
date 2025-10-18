// hooks/useBackgroundRemoval.ts
import { useState, useEffect, useCallback } from 'react';
import { AutoModel, AutoProcessor, env, RawImage } from '@xenova/transformers';
import type { PreTrainedModel, Processor } from '@xenova/transformers';

// Configure transformers environment
env.allowLocalModels = false;
env.backends.onnx.wasm.proxy = true;

interface UseBackgroundRemovalReturn {
  removeBackground: (imageFile: File | string) => Promise<string | null>;
  isModelLoading: boolean;
  isProcessing: boolean;
  error: string | null;
  modelReady: boolean;
}

interface ModelState {
  model: PreTrainedModel;
  processor: Processor;
}

export const useBackgroundRemoval = (): UseBackgroundRemovalReturn => {
  const [modelState, setModelState] = useState<ModelState | null>(null);
  const [isModelLoading, setIsModelLoading] = useState<boolean>(true);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Load model and processor on hook initialization
  useEffect(() => {
    const loadModel = async () => {
      try {
        setIsModelLoading(true);
        setError(null);

        const model = await AutoModel.from_pretrained('briaai/RMBG-1.4', {
          config: { model_type: 'custom' },
        });

        const processor = await AutoProcessor.from_pretrained('briaai/RMBG-1.4', {
          config: {
            do_normalize: true,
            do_pad: false,
            do_rescale: true,
            do_resize: true,
            image_mean: [0.5, 0.5, 0.5],
            feature_extractor_type: "ImageFeatureExtractor",
            image_std: [1, 1, 1],
            resample: 2,
            rescale_factor: 0.00392156862745098,
            size: { width: 1024, height: 1024 },
          }
        });

        setModelState({ model, processor });
        setIsModelLoading(false);
      } catch (err) {
        console.error('Error loading model:', err);
        setError('Failed to load AI model');
        setIsModelLoading(false);
      }
    };

    loadModel();
  }, []);

  // Convert File to data URL
  const fileToDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          resolve(e.target.result as string);
        } else {
          reject(new Error('Failed to read file'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  };

  // Main background removal function
  const removeBackground = useCallback(async (input: File | string): Promise<string | null> => {
    if (!modelState) {
      setError('Model not loaded');
      return null;
    }

    try {
      setIsProcessing(true);
      setError(null);

      // Convert input to URL if it's a File
      let imageUrl: string;
      if (input instanceof File) {
        imageUrl = await fileToDataURL(input);
      } else {
        imageUrl = input;
      }

      // Read and process image
      const image = await RawImage.fromURL(imageUrl);

      // Preprocess image
      const { pixel_values } = await modelState.processor(image);

      // Predict alpha matte
      const { output } = await modelState.model({ input: pixel_values });

      // Resize mask back to original size
      const mask = await RawImage.fromTensor(
        output[0].mul(255).to('uint8')
      ).resize(image.width, image.height);

      // Create canvas and apply background removal
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        throw new Error('Failed to get canvas context');
      }

      // Draw original image
      ctx.drawImage(image.toCanvas(), 0, 0);

      // Update alpha channel with mask
      const pixelData = ctx.getImageData(0, 0, image.width, image.height);
      for (let i = 0; i < mask.data.length; ++i) {
        pixelData.data[4 * i + 3] = mask.data[i];
      }
      ctx.putImageData(pixelData, 0, 0);

      // Return the processed image as data URL
      return canvas.toDataURL('image/png');

    } catch (err) {
      console.error('Background removal error:', err);
      setError('Failed to process image');
      return null;
    } finally {
      setIsProcessing(false);
    }
  }, [modelState]);

  return {
    removeBackground,
    isModelLoading,
    isProcessing,
    error,
    modelReady: !!modelState && !isModelLoading,
  };
};