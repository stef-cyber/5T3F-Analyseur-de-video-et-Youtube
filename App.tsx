import React, { useState, useCallback, useRef } from 'react';
import type { Report, Screenshot } from './types';
import { generateVideoReport, extractVideoData, generateShotChangesFromTranscription } from './services/geminiService';
import { extractFrameAsDataURL, getVideoDuration } from './utils/videoUtils';
import jsPDF from 'jspdf';

import Header from './components/Header';
import VideoInput from './components/VideoInput';
import Button from './components/Button';
import ReportDisplay from './components/ReportDisplay';
import Loader from './components/Loader';
import SparklesIcon from './components/icons/SparklesIcon';
import ScanIcon from './components/icons/ScanIcon';
import FileDownIcon from './components/icons/FileDownIcon';
import ImageModal from './components/ImageModal';
import YouTubePlayer from './components/YouTubePlayer';
import ScissorsIcon from './components/icons/ScissorsIcon';

const defaultTranscription = `## Partie IV : Mise en œuvre et recommandations

### 4.1 Feuille de route pour la mise en œuvre : du plan à la réalité

L'exécution de ce projet peut être divisée en plusieurs étapes pratiques pour une équipe de développement.
1.  **Configuration de l'environnement GCP** : La première étape est d'activer un compte de facturation et de créer un nouveau projet Google Cloud.[7] Il faut ensuite activer les API \`Cloud Speech-to-Text\`, \`Video Intelligence\` et \`Gemini\` dans la console.[6, 16] La création d'un compte de service avec les autorisations appropriées est essentielle pour l'authentification des requêtes de l'API.[6, 7, 8]
2.  **Développement du backend** : L'équipe de développement doit créer une application qui gère les téléversements vidéo, les stocke dans un bucket Cloud Storage [5], et orchestre les appels API. Le backend doit d'abord appeler les API \`GCS-t-T\` et \`GCVI\` pour obtenir la transcription et les horodatages des changements de plan, puis passer ces données à l'API \`Gemini\`.
3.  **Intégration du prompt** : Le prompt détaillé doit être intégré dans le code du backend. L'application enverra les données structurées (transcription et horodatages) à l'API \`Gemini\` dans le format spécifié, puis elle gérera et validera la réponse JSON en provenance du modèle.
4.  **Génération de documents** : L'étape finale est la mise en œuvre de la génération du document PDF. Le script de génération de PDF, en utilisant une bibliothèque telle que ReportLab, lira la réponse JSON structurée de l'API \`Gemini\` et créera un rapport final. L'application devrait être capable d'insérer des images extraites de la vidéo (captures d'écran des changements de plan) aux points appropriés du rapport pour l'enrichir visuellement.`;

const defaultShotChanges = `00:00:00\n00:00:10\n00:00:25\n00:00:40`;

const App: React.FC = () => {
    const [inputMode, setInputMode] = useState<'file' | 'url'>('file');
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [youtubeUrl, setYoutubeUrl] = useState<string>('');
    const [videoDuration, setVideoDuration] = useState<number>(0);
    const [transcription, setTranscription] = useState<string>(defaultTranscription);
    const [shotChanges, setShotChanges] = useState<string>(defaultShotChanges);
    
    const [report, setReport] = useState<Report | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [isGeneratingScreenshots, setIsGeneratingScreenshots] = useState<boolean>(false);
    const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);

    const [isExtracting, setIsExtracting] = useState<boolean>(false);
    const [extractionError, setExtractionError] = useState<string | null>(null);
    
    const [isCuttingShots, setIsCuttingShots] = useState<boolean>(false);
    const [cuttingError, setCuttingError] = useState<string | null>(null);
    
    const [zoomedImage, setZoomedImage] = useState<string | null>(null);
    
    const reportRef = useRef<HTMLDivElement>(null);

    const resetState = () => {
        setReport(null);
        setError(null);
        setExtractionError(null);
        setCuttingError(null);
        setTranscription(defaultTranscription);
        setShotChanges(defaultShotChanges);
    };

    const handleInputModeChange = (mode: 'file' | 'url') => {
        setInputMode(mode);
        setVideoFile(null);
        setYoutubeUrl('');
        setVideoDuration(0);
        resetState();
    };

    const handleYoutubeUrlChange = (url: string) => {
        setYoutubeUrl(url);
        setReport(null);
        if (url) {
            setTranscription('');
            setShotChanges('');
        }
    };

    const handleFileChange = async (file: File | null) => {
        setVideoFile(file);
        setReport(null);
        setError(null);
        setExtractionError(null);
        
        if (file) {
            setTranscription('');
            setShotChanges('');
            try {
                const duration = await getVideoDuration(file);
                setVideoDuration(duration);
            } catch (e) {
                console.error("Could not get video duration", e);
                setExtractionError("Impossible de lire les métadonnées de la vidéo.");
                setVideoDuration(0);
            }
        } else {
            setVideoDuration(0);
        }
    };

    const handleExtractData = useCallback(async () => {
        if (!videoFile) {
            setExtractionError("Veuillez d'abord sélectionner un fichier vidéo.");
            return;
        }

        setIsExtracting(true);
        setExtractionError(null);
        setError(null);
        setReport(null);

        try {
            const { transcription, shot_changes } = await extractVideoData(videoFile);
            setTranscription(transcription);
            setShotChanges(shot_changes.join('\n'));
        } catch (err: any) {
            console.error(err);
            setExtractionError(err.message || "Une erreur est survenue lors de l'analyse de la vidéo.");
        } finally {
            setIsExtracting(false);
        }
    }, [videoFile]);
    
    const handleIntelligentCut = useCallback(async () => {
        if (!transcription) {
            setCuttingError("La transcription est nécessaire pour le découpage intelligent.");
            return;
        }

        setIsCuttingShots(true);
        setCuttingError(null);
        setError(null);

        try {
            const suggestedShots = await generateShotChangesFromTranscription(transcription);
            setShotChanges(suggestedShots.join('\n'));
        } catch (err: any) {
            console.error(err);
            setCuttingError(err.message || "Une erreur est survenue lors du découpage intelligent.");
        } finally {
            setIsCuttingShots(false);
        }

    }, [transcription]);

    const parseTimestamp = (timestamp: string): number => {
        const parts = timestamp.split(':').map(Number);
        if (parts.length === 3) {
            return parts[0] * 3600 + parts[1] * 60 + parts[2];
        } else if (parts.length === 2) {
            return parts[0] * 60 + parts[1];
        }
        return 0;
    };

    const handleGenerateReport = useCallback(async () => {
        if (!transcription || !shotChanges) {
            setError("La transcription et les changements de plan sont requis.");
            return;
        }
        
        setIsLoading(true);
        setError(null);
        setReport(null);

        try {
            const shotChangesArray = shotChanges.split('\n').filter(ts => ts.trim() !== '');
            const generatedReport = await generateVideoReport(videoFile, transcription, shotChangesArray);
            
            // Only generate screenshots if we are in file mode
            if (inputMode === 'file' && videoFile && videoDuration > 0) {
                 setReport(generatedReport);
                 setIsGeneratingScreenshots(true);
                const momentsWithScreenshots = await Promise.all(
                    generatedReport.moments_cles.map(async (moment, index) => {
                        const screenshots: Screenshot[] = [];
                        const startTime = parseTimestamp(moment.horodatage);
                        const nextMoment = generatedReport.moments_cles[index + 1];
                        const endTime = nextMoment ? parseTimestamp(nextMoment.horodatage) : videoDuration;

                        const screenshotPromises: Promise<Screenshot | null>[] = [];
                        for (let t = startTime; t < endTime; t += 5) {
                           const time = Math.min(t, videoDuration);
                           screenshotPromises.push(
                                extractFrameAsDataURL(videoFile, time)
                                    .then(dataUrl => ({ dataUrl, timestamp: time, selected: true }))
                                    .catch(e => {
                                        console.error(`Failed to get screenshot at ${time}s`, e);
                                        return null;
                                    })
                           );
                        }
                        
                        const resolvedScreenshots = await Promise.all(screenshotPromises);
                        return { ...moment, screenshots: resolvedScreenshots.filter((s): s is Screenshot => s !== null) };
                    })
                );
                setReport({ ...generatedReport, moments_cles: momentsWithScreenshots });
                setIsGeneratingScreenshots(false);
            } else {
                 // For URL mode or no video file, set report without screenshots
                 setReport(generatedReport);
            }

        } catch (err: any) {
            console.error(err);
            setError(err.message || "Une erreur est survenue lors de la génération du rapport.");
        } finally {
            setIsLoading(false);
        }
    }, [videoFile, transcription, shotChanges, videoDuration, inputMode]);
    
    const handleScreenshotSelectionChange = (momentIndex: number, screenshotIndex: number, isSelected: boolean) => {
        setReport(prevReport => {
            if (!prevReport) return null;
            const newMoments = [...prevReport.moments_cles];
            const moment = newMoments[momentIndex];
            if (moment && moment.screenshots) {
                const newScreenshots = [...moment.screenshots];
                const screenshot = newScreenshots[screenshotIndex];
                if (screenshot) {
                    newScreenshots[screenshotIndex] = { ...screenshot, selected: isSelected };
                    newMoments[momentIndex] = { ...moment, screenshots: newScreenshots };
                    return { ...prevReport, moments_cles: newMoments };
                }
            }
            return prevReport;
        });
    };

    const handleZoomScreenshot = (dataUrl: string) => {
        setZoomedImage(dataUrl);
    };

    const handleCloseModal = () => {
        setZoomedImage(null);
    };

    const handleExportPdf = useCallback(async () => {
        if (!report) return;

        setIsExportingPdf(true);
        setError(null);
        
        try {
            const doc = new jsPDF('p', 'mm', 'a4');
            const margin = 15;
            const docWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const maxLineWidth = docWidth - margin * 2;
            let y = margin;

            const checkPageBreak = (heightNeeded: number) => {
                if (y + heightNeeded > pageHeight - margin) {
                    doc.addPage();
                    y = margin;
                }
            };

            // Title
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(22);
            doc.setTextColor('#000000');
            const titleLines = doc.splitTextToSize(report.titre_rapport, maxLineWidth);
            checkPageBreak(doc.getTextDimensions(titleLines).h);
            doc.text(titleLines, margin, y);
            y += doc.getTextDimensions(titleLines).h + 6;

            // Global Summary
            doc.setFont('helvetica', 'italic');
            doc.setFontSize(11);
            doc.setTextColor('#555555');
            const summaryLines = doc.splitTextToSize(report.resume_global, maxLineWidth);
            checkPageBreak(doc.getTextDimensions(summaryLines).h);
            doc.text(summaryLines, margin, y);
            y += doc.getTextDimensions(summaryLines).h + 10;
            
            // Key Moments Title
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(16);
            doc.setTextColor('#000000');
            checkPageBreak(10);
            doc.text('Moments Clés', margin, y);
            y += 8;
            
            for (const moment of report.moments_cles) {
                checkPageBreak(20); // Minimum space for a new moment
                
                // Timestamp and Description
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(12);
                doc.setTextColor('#000000');
                const momentTitle = `${moment.horodatage} - ${moment.description}`;
                const momentTitleLines = doc.splitTextToSize(momentTitle, maxLineWidth);
                checkPageBreak(doc.getTextDimensions(momentTitleLines).h);
                doc.text(momentTitleLines, margin, y);
                y += doc.getTextDimensions(momentTitleLines).h + 4;
                
                // Detailed Summary
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(10);
                const detailLines = doc.splitTextToSize(moment.resume_detaille, maxLineWidth);
                checkPageBreak(doc.getTextDimensions(detailLines).h);
                doc.text(detailLines, margin, y);
                y += doc.getTextDimensions(detailLines).h + 5;
                
                // Screenshots
                const selectedScreenshots = moment.screenshots?.filter(s => s.selected) || [];
                if (selectedScreenshots.length > 0) {
                    const numCols = Math.min(selectedScreenshots.length, 3);
                    const imgGutter = 2;
                    const imgWidth = (maxLineWidth - (numCols - 1) * imgGutter) / numCols;
                    let x = margin;
                    let rowMaxHeight = 0;

                    for (let i = 0; i < selectedScreenshots.length; i++) {
                        const screenshot = selectedScreenshots[i];
                        const img = new Image();
                        img.src = screenshot.dataUrl;
                        await new Promise(resolve => { img.onload = resolve; });
                        
                        const imgHeight = img.height * imgWidth / img.width;
                        rowMaxHeight = Math.max(rowMaxHeight, imgHeight);

                        if (i % numCols === 0 && i > 0) { // Start of a new row
                            x = margin;
                            y += rowMaxHeight + imgGutter;
                            rowMaxHeight = 0; // Reset for the new row
                        }
                        
                        checkPageBreak(imgHeight + 5); // check space for the current row
                        
                        if (i % numCols === 0) {
                             rowMaxHeight = Math.max(rowMaxHeight, imgHeight);
                        }


                        doc.addImage(screenshot.dataUrl, 'PNG', x, y, imgWidth, imgHeight);
                        x += imgWidth + imgGutter;
                    }
                    y += rowMaxHeight + 5;
                }
                y += 5; 
            }
            
            // Full Transcription
            checkPageBreak(20);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(16);
            doc.setTextColor('#000000');
            doc.text('Transcription Complète (Révisée et Traduite)', margin, y);
            y += 8;

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            const transcriptionLines = doc.splitTextToSize(report.transcription_revisee, maxLineWidth);
            
            // Manual pagination for transcription
            for (const line of transcriptionLines) {
                const lineHeight = doc.getTextDimensions(line).h;
                checkPageBreak(lineHeight);
                doc.text(line, margin, y);
                y += lineHeight;
            }
            
            doc.save(`rapport-video-${report.titre_rapport.replace(/\s/g, '_')}.pdf`);

        } catch (err) {
            console.error("Failed to export PDF", err);
            setError("Une erreur est survenue lors de l'exportation PDF.");
        } finally {
            setIsExportingPdf(false);
        }
    }, [report]);

    const disableActions = isLoading || isExtracting || isGeneratingScreenshots || isCuttingShots;
    const canAnalyze = inputMode === 'file' && !!videoFile;
    const canExport = !!report && (inputMode === 'url' || !isGeneratingScreenshots);


    return (
        <div className="min-h-screen bg-slate-900 text-slate-200 font-sans">
            <main className="container mx-auto px-4 py-8">
                <Header />
                <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                    {/* Input Section */}
                    <div className="bg-slate-800/50 p-6 rounded-lg border border-slate-700 space-y-6 self-start">
                        <VideoInput 
                            selectedFile={videoFile} 
                            onFileChange={handleFileChange}
                            inputMode={inputMode}
                            onInputModeChange={handleInputModeChange}
                            youtubeUrl={youtubeUrl}
                            onYoutubeUrlChange={handleYoutubeUrlChange}
                            disabled={disableActions}
                        />

                        {inputMode === 'url' && youtubeUrl && (
                             <YouTubePlayer url={youtubeUrl} />
                        )}

                        <div className="space-y-2">
                            <div className="relative group">
                                <Button onClick={handleExtractData} isLoading={isExtracting} disabled={!canAnalyze || disableActions} loadingText="Analyse en cours...">
                                    <ScanIcon className="w-5 h-5" />
                                    Analyser la Vidéo pour extraire les données
                                </Button>
                                {!canAnalyze && (
                                <div className="absolute bottom-full mb-2 w-full px-4 hidden group-hover:block">
                                    <div className="bg-slate-900 text-slate-300 text-xs rounded py-2 px-3 text-center shadow-lg">
                                        L'analyse automatique n'est disponible que pour les fichiers vidéo téléversés.
                                    </div>
                                </div>
                                )}
                            </div>
                            {extractionError && (
                                <div className="text-center text-red-400 text-sm">
                                    <p>{extractionError}</p>
                                </div>
                            )}
                        </div>
                        
                        <div>
                            <label htmlFor="transcription" className="block text-sm font-medium text-slate-300 mb-2">
                                Transcription
                            </label>
                            <textarea
                                id="transcription"
                                value={transcription}
                                onChange={(e) => setTranscription(e.target.value)}
                                placeholder="Collez ici la transcription complète de la vidéo ou extrayez-la automatiquement de la vidéo..."
                                disabled={disableActions}
                                className="w-full h-48 p-3 bg-slate-800 border border-slate-700 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors duration-200 resize-y"
                            />
                        </div>

                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <label htmlFor="shot-changes" className="block text-sm font-medium text-slate-300">
                                    Changements de Plan (un par ligne, ex: 00:01:23)
                                </label>
                                <Button 
                                    onClick={handleIntelligentCut} 
                                    isLoading={isCuttingShots} 
                                    disabled={!transcription || disableActions} 
                                    loadingText=""
                                    className="!w-auto px-3 py-1 text-xs bg-cyan-700/50 hover:bg-cyan-600/50"
                                    title="Découpage intelligent basé sur la transcription"
                                >
                                    <ScissorsIcon className="w-4 h-4 mr-1"/>
                                    Découpage IA
                                </Button>
                            </div>
                            <textarea
                                id="shot-changes"
                                value={shotChanges}
                                onChange={(e) => setShotChanges(e.target.value)}
                                placeholder="00:00:05&#10;00:00:12&#10;..."
                                disabled={disableActions}
                                className="w-full h-48 p-3 bg-slate-800 border border-slate-700 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors duration-200 resize-y"
                            />
                             {cuttingError && (
                                <div className="text-center text-red-400 text-sm mt-2">
                                    <p>{cuttingError}</p>
                                </div>
                            )}
                        </div>

                        <Button onClick={handleGenerateReport} isLoading={isLoading} disabled={disableActions || !transcription || !shotChanges} loadingText="Génération en cours...">
                            <SparklesIcon className="w-5 h-5" />
                            Générer le Rapport
                        </Button>
                    </div>

                    {/* Output Section */}
                    <div className="bg-slate-800/50 p-6 rounded-lg border border-slate-700 min-h-[400px]">
                        {isLoading && <Loader />}
                        {error && (
                            <div className="text-center text-red-400 bg-red-900/50 p-4 rounded-md">
                                <p className="font-semibold">Erreur</p>
                                <p>{error}</p>
                            </div>
                        )}
                        {!isLoading && !error && !report && (
                           <div className="flex flex-col items-center justify-center h-full text-slate-500 text-center">
                                <SparklesIcon className="w-16 h-16 mb-4"/>
                                <h3 className="text-xl font-semibold">Votre rapport apparaîtra ici</h3>
                                <p>Remplissez les champs manuellement ou analysez une vidéo.</p>
                           </div>
                        )}
                        {report && (
                            <>
                                 <ReportDisplay 
                                    ref={reportRef} 
                                    report={report} 
                                    isGeneratingScreenshots={isGeneratingScreenshots} 
                                    onScreenshotSelectionChange={handleScreenshotSelectionChange}
                                    onZoomScreenshot={handleZoomScreenshot}
                                />
                                <div className="mt-6 border-t border-slate-700 pt-6">
                                    <Button onClick={handleExportPdf} isLoading={isExportingPdf} disabled={!canExport} loadingText="Exportation...">
                                        <FileDownIcon className="w-5 h-5" />
                                        Exporter en PDF
                                    </Button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </main>
            {zoomedImage && <ImageModal imageUrl={zoomedImage} onClose={handleCloseModal} />}
        </div>
    );
};

export default App;