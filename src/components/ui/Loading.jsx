import React from 'react';
import { CarregandoRupestre } from '../common/Rupestre';

const Loading = ({ 
  variant = 'spinner',
  size = 'medium',
  text = 'Carregando...',
  className = '',
  ...props 
}) => {
  const sizes = {
    small: 'w-4 h-4',
    medium: 'w-8 h-8',
    large: 'w-12 h-12'
  };
  
  const spinnerClasses = `${sizes[size]} border-2 border-areia border-t-brand rounded-full animate-spin`;
  
  // Tamanho médio ou grande: figuras da Serra da Capivara pulando; pequeno: o círculo de sempre
  const variants = {
    spinner: size === 'small' ? (
      <div className="flex flex-col items-center justify-center space-y-3">
        <div className={spinnerClasses}></div>
        {text && <p className="text-gray-600 text-sm">{text}</p>}
      </div>
    ) : (
      <div className="flex flex-col items-center justify-center space-y-3" role="status">
        <CarregandoRupestre tamanho={size === 'large' ? 'h-14' : 'h-10'} />
        {text && <p className="text-muted text-sm">{text}</p>}
      </div>
    ),
    circulo: (
      <div className="flex flex-col items-center justify-center space-y-3">
        <div className={spinnerClasses}></div>
        {text && <p className="text-gray-600 text-sm">{text}</p>}
      </div>
    ),
    dots: (
      <div className="flex items-center justify-center space-x-1">
        <div className="w-2 h-2 bg-brand rounded-full animate-bounce"></div>
        <div className="w-2 h-2 bg-brand rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
        <div className="w-2 h-2 bg-brand rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
      </div>
    ),
    pulse: (
      <div className="flex flex-col items-center justify-center space-y-3">
        <div className={`${sizes[size]} bg-brand rounded-full animate-pulse`}></div>
        {text && <p className="text-gray-600 text-sm">{text}</p>}
      </div>
    )
  };
  
  return (
    <div className={`flex items-center justify-center p-4 ${className}`} {...props}>
      {variants[variant]}
    </div>
  );
};

export default Loading;
