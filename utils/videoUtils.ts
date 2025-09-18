/**
 * Extracts a frame from a video file at a specific time.
 * @param videoFile The video file.
 * @param timeInSeconds The time in seconds to capture the frame.
 * @returns A Promise that resolves with a data URL (base64) of the captured frame.
 */
export const extractFrameAsDataURL = (videoFile: File, timeInSeconds: number): Promise<string> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    const videoUrl = URL.createObjectURL(videoFile);

    video.style.display = 'none';
    canvas.style.display = 'none';
    document.body.appendChild(video);
    document.body.appendChild(canvas);

    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;

    const onSeeked = () => {
      if (!context) {
        cleanup();
        return reject(new Error('Canvas 2D context not available.'));
      }
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/png');
      cleanup();
      resolve(dataUrl);
    };
    
    const onLoadedMetadata = () => {
        // Fix for iOS where currentTime needs to be set after a delay
        setTimeout(() => {
          video.currentTime = timeInSeconds;
        }, 200);
    };

    const onError = (e: Event) => {
        console.error('Video error:', e);
        cleanup();
        reject(new Error('Failed to load or process video for screenshot.'));
    };

    const cleanup = () => {
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('error', onError);
      URL.revokeObjectURL(videoUrl);
      video.remove();
      canvas.remove();
    };

    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('seeked', onSeeked);
    video.addEventListener('error', onError);

    video.load();
  });
};


/**
 * Gets the duration of a video file.
 * @param videoFile The video file.
 * @returns A Promise that resolves with the duration in seconds.
 */
export const getVideoDuration = (videoFile: File): Promise<number> => {
    return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        const videoUrl = URL.createObjectURL(videoFile);
        video.src = videoUrl;

        const onLoadedMetadata = () => {
            URL.revokeObjectURL(videoUrl);
            video.remove();
            resolve(video.duration);
        };

        const onError = () => {
            URL.revokeObjectURL(videoUrl);
            video.remove();
            reject('Could not load video metadata.');
        };
        
        video.addEventListener('loadedmetadata', onLoadedMetadata);
        video.addEventListener('error', onError);
    });
};