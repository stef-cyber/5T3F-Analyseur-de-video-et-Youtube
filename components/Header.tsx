
import React from 'react';

const Header: React.FC = () => {
    return (
        <header className="text-center p-4 md:p-6">
            <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 text-transparent bg-clip-text mb-2">
                Analyseur de Contenu Vidéo IA
            </h1>
            <p className="text-slate-400 text-md md:text-lg max-w-3xl mx-auto">
                Transformez vos vidéos en rapports structurés. Téléversez une vidéo, fournissez sa transcription et les changements de plan pour générer une analyse complète.
            </p>
        </header>
    );
};

export default Header;
