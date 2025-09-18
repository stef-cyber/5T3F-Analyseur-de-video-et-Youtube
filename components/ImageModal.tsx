import React from 'react';
import XIcon from './icons/XIcon';

interface ImageModalProps {
  imageUrl: string;
  onClose: () => void;
}

const ImageModal: React.FC<ImageModalProps> = ({ imageUrl, onClose }) => {
  return (
    <div 
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div 
        className="relative max-w-4xl max-h-[90vh] p-4"
        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking on the image container
      >
        <img src={imageUrl} alt="Capture d'écran agrandie" className="w-full h-full object-contain rounded-md" />
        <button 
          onClick={onClose}
          className="absolute -top-2 -right-2 bg-slate-800 text-white p-2 rounded-full hover:bg-slate-700 transition-colors shadow-lg"
          aria-label="Fermer"
        >
          <XIcon className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};

export default ImageModal;
