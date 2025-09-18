import React, { useRef } from 'react';
import VideoIcon from './icons/VideoIcon';
import TrashIcon from './icons/TrashIcon';
import LinkIcon from './icons/LinkIcon';

type InputMode = 'file' | 'url';

interface VideoInputProps {
    selectedFile: File | null;
    onFileChange: (file: File | null) => void;
    inputMode: InputMode;
    onInputModeChange: (mode: InputMode) => void;
    youtubeUrl: string;
    onYoutubeUrlChange: (url: string) => void;
    disabled: boolean;
}

const VideoInput: React.FC<VideoInputProps> = ({ 
    selectedFile, 
    onFileChange, 
    inputMode, 
    onInputModeChange,
    youtubeUrl,
    onYoutubeUrlChange,
    disabled
}) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0] || null;
        onFileChange(file);
    };

    const handleDragOver = (event: React.DragEvent<HTMLLabelElement>) => {
        event.preventDefault();
    };

    const handleDrop = (event: React.DragEvent<HTMLLabelElement>) => {
        event.preventDefault();
        const file = event.dataTransfer.files?.[0] || null;
        onFileChange(file);
    };

    const handleRemoveFile = (event: React.MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        event.preventDefault();
        onFileChange(null);
        if(fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }

    const TabButton: React.FC<{
        mode: InputMode;
        label: string;
        icon: React.ReactNode;
    }> = ({ mode, label, icon }) => (
        <button
            onClick={() => onInputModeChange(mode)}
            disabled={disabled}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-t-md transition-colors disabled:opacity-50 ${
                inputMode === mode
                    ? 'bg-slate-800 text-purple-400 border-b-2 border-purple-400'
                    : 'bg-slate-900/50 text-slate-400 hover:bg-slate-800/70'
            }`}
        >
            {icon}
            {label}
        </button>
    );

    return (
        <div>
             <label className="block text-sm font-medium text-slate-300 mb-2">
                Source Vidéo
            </label>
            <div className="flex">
                <TabButton mode="file" label="Fichier Vidéo" icon={<VideoIcon className="w-5 h-5"/>} />
                <TabButton mode="url" label="URL YouTube" icon={<LinkIcon className="w-5 h-5"/>} />
            </div>

            {inputMode === 'file' ? (
                 <label
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    className={`relative flex flex-col items-center justify-center w-full h-32 px-4 transition bg-slate-800 border-2 border-slate-700 border-dashed rounded-b-md appearance-none ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:border-purple-500 focus:outline-none'}`}
                >
                    {selectedFile ? (
                        <div className="text-center">
                            <p className="font-medium text-slate-300">{selectedFile.name}</p>
                            <p className="text-xs text-slate-500">
                                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                            <button 
                                onClick={handleRemoveFile}
                                className="absolute top-2 right-2 p-1 text-slate-400 hover:text-red-400 rounded-full hover:bg-slate-700 transition-colors"
                                aria-label="Supprimer le fichier"
                                disabled={disabled}
                            >
                                <TrashIcon className="w-5 h-5"/>
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center space-y-2 text-slate-400">
                            <VideoIcon className="w-8 h-8"/>
                            <span className="font-medium">
                                Glissez-déposez une vidéo, ou <span className="text-purple-400">cliquez pour choisir</span>
                            </span>
                            <span className="text-xs">MP4, MOV, AVI, etc.</span>
                        </div>
                    )}
                    <input
                        ref={fileInputRef}
                        id="video-upload"
                        type="file"
                        accept="video/*"
                        onChange={handleFileSelect}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        disabled={disabled}
                    />
                </label>
            ) : (
                <div className="bg-slate-800 p-4 rounded-b-md">
                    <input
                        type="url"
                        value={youtubeUrl}
                        onChange={(e) => onYoutubeUrlChange(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=..."
                        disabled={disabled}
                        className="w-full p-3 bg-slate-900/80 border border-slate-700 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors duration-200"
                    />
                </div>
            )}
        </div>
    );
};

export default VideoInput;