import React, { forwardRef } from 'react';
import type { Report, KeyMoment, Screenshot } from '../types';
import CheckIcon from './icons/CheckIcon';
import ZoomInIcon from './icons/ZoomInIcon';

interface ReportDisplayProps {
    report: Report;
    isGeneratingScreenshots: boolean;
    onScreenshotSelectionChange: (momentIndex: number, screenshotIndex: number, isSelected: boolean) => void;
    onZoomScreenshot: (dataUrl: string) => void;
}

const ScreenshotLoader: React.FC = () => (
    <div className="w-full aspect-video bg-slate-700/50 rounded-md flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"></div>
    </div>
);

const ScreenshotGallery: React.FC<{
    momentIndex: number;
    screenshots: Screenshot[];
    onSelectionChange: (momentIndex: number, screenshotIndex: number, isSelected: boolean) => void;
    onZoom: (dataUrl: string) => void;
}> = ({ momentIndex, screenshots, onSelectionChange, onZoom }) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 gap-2 mt-4">
        {screenshots.map((screenshot, screenshotIndex) => (
            <div key={screenshot.timestamp} className="relative group" data-moment-index={momentIndex} data-screenshot-index={screenshotIndex}>
                <img src={screenshot.dataUrl} alt={`Capture d'écran à ${screenshot.timestamp}s`} className="rounded-md w-full h-auto aspect-video object-cover border border-slate-600"/>
                <div className="absolute inset-0 flex items-center justify-center gap-4 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity">
                    <label className="flex items-center gap-2 cursor-pointer p-2" htmlFor={`cb-${momentIndex}-${screenshotIndex}`}>
                         <div className={`w-6 h-6 rounded-md flex items-center justify-center border-2 ${screenshot.selected ? 'border-purple-500 bg-purple-600' : 'border-slate-400 bg-slate-800/50'}`}>
                            {screenshot.selected && <CheckIcon className="w-4 h-4 text-white"/>}
                        </div>
                    </label>
                    <input
                        id={`cb-${momentIndex}-${screenshotIndex}`}
                        type="checkbox"
                        className="absolute opacity-0 w-0 h-0"
                        checked={screenshot.selected}
                        onChange={(e) => onSelectionChange(momentIndex, screenshotIndex, e.target.checked)}
                    />
                    <button onClick={() => onZoom(screenshot.dataUrl)} className="text-white p-2 rounded-full hover:bg-slate-700/50 transition-colors" aria-label="Agrandir l'image">
                        <ZoomInIcon className="w-6 h-6" />
                    </button>
                </div>
            </div>
        ))}
    </div>
);


const KeyMomentCard: React.FC<{ 
    moment: KeyMoment; 
    momentIndex: number;
    isGeneratingScreenshots: boolean;
    onScreenshotSelectionChange: (momentIndex: number, screenshotIndex: number, isSelected: boolean) => void;
    onZoomScreenshot: (dataUrl: string) => void;
}> = ({ moment, momentIndex, isGeneratingScreenshots, onScreenshotSelectionChange, onZoomScreenshot }) => (
    <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700 transition-all duration-300">
        <div className="flex items-center gap-3 mb-2">
            <span className="bg-cyan-900/50 text-cyan-300 text-xs font-mono px-2 py-1 rounded">
                {moment.horodatage}
            </span>
            <h4 className="font-semibold text-slate-100">{moment.description}</h4>
        </div>
        <p className="text-slate-400 text-sm italic border-l-2 border-slate-600 pl-3 mb-4">
            "{moment.transcription_associee}"
        </p>
        <h5 className="font-semibold text-slate-300 mb-1 text-sm">Résumé Détaillé :</h5>
        <p className="text-slate-400 text-sm mb-4">
            {moment.resume_detaille}
        </p>

        {isGeneratingScreenshots && <ScreenshotLoader />}
        
        {moment.screenshots && moment.screenshots.length > 0 && (
            <div>
                <h6 className="font-semibold text-slate-400 text-xs mb-2">Captures d'écran (sélectionnez pour l'export) :</h6>
                <ScreenshotGallery 
                    momentIndex={momentIndex}
                    screenshots={moment.screenshots} 
                    onSelectionChange={onScreenshotSelectionChange}
                    onZoom={onZoomScreenshot}
                />
            </div>
        )}
    </div>
);

const ReportDisplay = forwardRef<HTMLDivElement, ReportDisplayProps>(({ report, isGeneratingScreenshots, onScreenshotSelectionChange, onZoomScreenshot }, ref) => {
    return (
        <div className="animate-fade-in" id="report-content" ref={ref}>
            <div className="space-y-6">
                <div>
                    <h2 className="text-2xl font-bold text-slate-100 mb-2">{report.titre_rapport}</h2>
                    <p className="text-slate-300">{report.resume_global}</p>
                </div>
                
                <div className="border-t border-slate-700 pt-6">
                    <h3 className="text-xl font-semibold text-slate-200 mb-4">Moments Clés</h3>
                    <div className="space-y-4">
                        {report.moments_cles.map((moment, index) => (
                            <KeyMomentCard 
                                key={index} 
                                moment={moment}
                                momentIndex={index}
                                isGeneratingScreenshots={isGeneratingScreenshots}
                                onScreenshotSelectionChange={onScreenshotSelectionChange}
                                onZoomScreenshot={onZoomScreenshot}
                             />
                        ))}
                    </div>
                </div>

                <div className="border-t border-slate-700 pt-6">
                     <h3 className="text-xl font-semibold text-slate-200 mb-4">Transcription Complète (Révisée et Traduite)</h3>
                     <div className="bg-slate-900/80 p-4 rounded-md border border-slate-800 max-h-[500px] overflow-y-auto">
                        <p className="text-slate-400 whitespace-pre-wrap text-sm leading-relaxed">
                            {report.transcription_revisee}
                        </p>
                     </div>
                </div>
            </div>
        </div>
    );
});

export default ReportDisplay;