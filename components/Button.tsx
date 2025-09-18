import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    isLoading?: boolean;
    loadingText?: string;
    children: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({ isLoading, loadingText = "Analyse en cours...", children, ...props }) => {
    return (
        <button
            className="w-full flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white bg-purple-600 rounded-md shadow-lg hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-slate-900 transition-colors duration-300 disabled:bg-slate-600 disabled:cursor-not-allowed"
            disabled={isLoading}
            {...props}
        >
            {isLoading ? (
                <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>{loadingText}</span>
                </>
            ) : (
                children
            )}
        </button>
    );
};

export default Button;