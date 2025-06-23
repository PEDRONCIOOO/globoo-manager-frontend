// Toast.tsx - Componente de Toast Completo e Fofinho em TypeScript
import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, AlertCircle, X, Plus, Trash2, Moon, Sun, Heart, Coffee, Zap, Info } from 'lucide-react';

// Types
export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'love' | 'energy';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastData {
  id: number;
  type: ToastType;
  title: string;
  message?: string;
  emoji?: string;
  action?: ToastAction;
}

export interface ToastProps {
  toast: ToastData;
  onClose: (id: number) => void;
  isDark: boolean;
}

export interface ToastContainerProps {
  toasts: ToastData[];
  onClose: (id: number) => void;
  isDark: boolean;
}

interface Item {
  id: number;
  name: string;
  emoji: string;
}

// Componente individual do Toast
const Toast: React.FC<ToastProps> = ({ toast, onClose, isDark }) => {
  const [isExiting, setIsExiting] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(100);

  const icons: Record<ToastType, React.ReactElement> = {
    success: <CheckCircle className="w-5 h-5 text-green-500" />,
    error: <XCircle className="w-5 h-5 text-red-500" />,
    warning: <AlertCircle className="w-5 h-5 text-yellow-500" />,
    info: <Info className="w-5 h-5 text-blue-500" />,
    love: <Heart className="w-5 h-5 text-pink-500" />,
    energy: <Zap className="w-5 h-5 text-purple-500" />
  };

  const bgColors = {
    light: {
      success: 'bg-green-50 border-green-200 text-green-800',
      error: 'bg-red-50 border-red-200 text-red-800',
      warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
      info: 'bg-blue-50 border-blue-200 text-blue-800',
      love: 'bg-pink-50 border-pink-200 text-pink-800',
      energy: 'bg-purple-50 border-purple-200 text-purple-800'
    },
    dark: {
      success: 'bg-green-900/30 border-green-700 text-green-200',
      error: 'bg-red-900/30 border-red-700 text-red-200',
      warning: 'bg-yellow-900/30 border-yellow-700 text-yellow-200',
      info: 'bg-blue-900/30 border-blue-700 text-blue-200',
      love: 'bg-pink-900/30 border-pink-700 text-pink-200',
      energy: 'bg-purple-900/30 border-purple-700 text-purple-200'
    }
  };

  // Timer de progresso e auto-fechar
  useEffect(() => {
    const duration = 5000;
    const interval = 50;
    const decrement = 100 / (duration / interval);

    const progressTimer = setInterval(() => {
      setProgress(prev => {
        if (prev <= 0) {
          clearInterval(progressTimer);
          // Chama onClose diretamente em vez de handleClose para evitar dependência
          setIsExiting(true);
          setTimeout(() => {
            onClose(toast.id);
          }, 300);
          return 0;
        }
        return prev - decrement;
      });
    }, interval);

    return () => clearInterval(progressTimer);
  }, [onClose, toast.id]); // Adiciona as dependências necessárias

  const handleClose = (): void => {
    setIsExiting(true);
    setTimeout(() => {
      onClose(toast.id);
    }, 300);
  };

  const progressColors: Record<ToastType, string> = {
    success: 'bg-green-400',
    error: 'bg-red-400',
    warning: 'bg-yellow-400',
    info: 'bg-blue-400',
    love: 'bg-pink-400',
    energy: 'bg-purple-400'
  };

  return (
    <div className={`
      relative overflow-hidden rounded-xl border-2 shadow-xl backdrop-blur-sm
      transform transition-all duration-300 ease-out
      ${isExiting ? 'translate-x-full opacity-0 scale-95' : 'translate-x-0 opacity-100 scale-100'}
      ${isDark ? bgColors.dark[toast.type] : bgColors.light[toast.type]}
      hover:scale-105 hover:shadow-2xl
      min-w-[320px] max-w-[400px]
    `}>
      {/* Barra de progresso */}
      <div className="absolute top-0 left-0 w-full h-1 bg-gray-200/30">
        <div 
          className={`h-full transition-all duration-75 ease-linear ${progressColors[toast.type]}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="p-4 pt-5">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 mt-0.5">
            {icons[toast.type]}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <p className="font-semibold text-sm truncate">{toast.title}</p>
              {toast.emoji && (
                <span className="text-lg animate-bounce">{toast.emoji}</span>
              )}
            </div>
            
            {toast.message && (
              <p className={`text-xs leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                {toast.message}
              </p>
            )}
            
            {toast.action && (
              <button 
                onClick={toast.action.onClick}
                className={`
                  mt-2 text-xs font-medium px-3 py-1 rounded-full transition-colors
                  ${isDark 
                    ? 'bg-white/10 hover:bg-white/20 text-white' 
                    : 'bg-gray-900/10 hover:bg-gray-900/20 text-gray-900'
                  }
                `}
              >
                {toast.action.label}
              </button>
            )}
          </div>
          
          <button
            onClick={handleClose}
            className={`
              flex-shrink-0 p-1 rounded-full transition-colors
              ${isDark 
                ? 'text-gray-400 hover:text-white hover:bg-white/10' 
                : 'text-gray-400 hover:text-gray-600 hover:bg-gray-900/10'
              }
            `}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

// Container dos Toasts
const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onClose, isDark }) => {
  return (
    <div className="fixed top-4 right-4 z-50 space-y-3 max-w-sm">
      {toasts.map(toast => (
        <Toast key={toast.id} toast={toast} onClose={onClose} isDark={isDark} />
      ))}
    </div>
  );
};

// Hook customizado para gerenciar toasts
export const useToast = () => {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const showToast = (
    type: ToastType,
    title: string,
    message: string = '',
    emoji: string = '',
    action: ToastAction | null = null
  ): void => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { 
      id, 
      type, 
      title, 
      message, 
      emoji, 
      ...(action && { action }) 
    }]);
  };

  const closeToast = (id: number): void => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  };

  const clearAllToasts = (): void => {
    setToasts([]);
  };

  return {
    toasts,
    showToast,
    closeToast,
    clearAllToasts
  };
};

// Componente principal de demonstração
const ToastDemo: React.FC = () => {
  const { toasts, showToast, closeToast } = useToast();
  const [isDark, setIsDark] = useState<boolean>(false);
  const [items, setItems] = useState<Item[]>([
    { id: 1, name: '🍕 Pizza Margherita', emoji: '🍕' },
    { id: 2, name: '🍔 Burger Deluxe', emoji: '🍔' },
    { id: 3, name: '🍜 Ramen Bowl', emoji: '🍜' }
  ]);

  const addItem = (): void => {
    const foodEmojis: string[] = ['🌮', '🍗', '🍰', '🍣', '🥗', '🍦', '🧁', '🍪'];
    const foodNames: string[] = ['Taco Supreme', 'Fried Chicken', 'Chocolate Cake', 'Sushi Roll', 'Caesar Salad', 'Ice Cream', 'Cupcake', 'Cookies'];
    
    setTimeout(() => {
      const randomIndex = Math.floor(Math.random() * foodEmojis.length);
      const newId = Math.max(...items.map(item => item.id)) + 1;
      const newItem: Item = { 
        id: newId, 
        name: `${foodEmojis[randomIndex]} ${foodNames[randomIndex]}`,
        emoji: foodEmojis[randomIndex]
      };
      
      setItems(prev => [...prev, newItem]);
      showToast(
        'success', 
        'Item adicionado com sucesso!', 
        `${newItem.name} foi adicionado ao seu cardápio 🎉`,
        '✨',
        {
          label: 'Ver cardápio',
          onClick: () => console.log('Ver cardápio clicado!')
        }
      );
    }, 500);
  };

  const deleteItem = (item: Item): void => {
    const hasError = Math.random() < 0.25;
    
    setTimeout(() => {
      if (hasError) {
        showToast(
          'error', 
          'Ops! Algo deu errado', 
          `Não conseguimos remover ${item.name}. O chef não deixou! 👨‍🍳`,
          '😅'
        );
      } else {
        setItems(prev => prev.filter(i => i.id !== item.id));
        showToast(
          'success', 
          'Item removido!', 
          `${item.name} foi removido do cardápio`,
          '🗑️'
        );
      }
    }, 400);
  };

  const showSpecialToasts = (): void => {
    const specialToasts = [
      {
        type: 'love' as ToastType,
        title: 'Obrigado por testar! 💖',
        message: 'Você é incrível! Continue programando com amor',
        emoji: '🥰'
      },
      {
        type: 'energy' as ToastType,
        title: 'Boost de energia!',
        message: 'Hora do café! ☕ Você merece uma pausa',
        emoji: '⚡'
      },
      {
        type: 'info' as ToastType,
        title: 'Dica do dia',
        message: 'Toast notifications melhoram muito a UX! 🚀',
        emoji: '💡'
      }
    ];

    specialToasts.forEach((toast, index) => {
      setTimeout(() => {
        showToast(toast.type, toast.title, toast.message, toast.emoji);
      }, index * 800);
    });
  };

  const showWarning = (): void => {
    showToast(
      'warning',
      'Atenção, desenvolvedor!',
      'Você está gastando muito tempo testando toasts... mas está sendo divertido! 😄',
      '⚠️',
      {
        label: 'Continuar testando',
        onClick: () => showToast('energy', 'Boa escolha!', 'Vamos continuar! 🎮', '🎉')
      }
    );
  };

  return (
    <div className={`min-h-screen transition-all duration-500 ${isDark ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50'}`}>
      <div className="p-8">
        <div className="max-w-3xl mx-auto">
          <div className={`rounded-2xl shadow-2xl p-8 transition-all duration-500 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white/80 backdrop-blur-sm'}`}>
            
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className={`text-4xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  🍞 Toast Notifications
                </h1>
                <p className={`text-lg ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  Super fofinho e completo! ✨
                </p>
              </div>
              
              <button
                onClick={() => setIsDark(!isDark)}
                className={`
                  p-3 rounded-full transition-all duration-300 hover:scale-110
                  ${isDark 
                    ? 'bg-yellow-500 text-yellow-900 hover:bg-yellow-400' 
                    : 'bg-gray-800 text-yellow-400 hover:bg-gray-700'
                  }
                `}
              >
                {isDark ? <Sun className="w-6 h-6" /> : <Moon className="w-6 h-6" />}
              </button>
            </div>
            
            {/* Action Buttons */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <button
                onClick={addItem}
                className="flex items-center justify-center gap-3 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white px-6 py-4 rounded-xl font-semibold transition-all duration-300 hover:scale-105 hover:shadow-lg"
              >
                <Plus className="w-5 h-5" />
                Adicionar Item 🍴
              </button>
              
              <button
                onClick={showWarning}
                className="flex items-center justify-center gap-3 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white px-6 py-4 rounded-xl font-semibold transition-all duration-300 hover:scale-105 hover:shadow-lg"
              >
                <AlertCircle className="w-5 h-5" />
                Mostrar Aviso ⚠️
              </button>
              
              <button
                onClick={showSpecialToasts}
                className="flex items-center justify-center gap-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-6 py-4 rounded-xl font-semibold transition-all duration-300 hover:scale-105 hover:shadow-lg"
              >
                <Heart className="w-5 h-5" />
                Toasts Especiais 💖
              </button>
            </div>

            {/* Items List */}
            <div className={`rounded-xl p-6 ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
              <div className="flex items-center gap-2 mb-6">
                <Coffee className={`w-6 h-6 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
                <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>
                  Cardápio Digital
                </h2>
              </div>
              
              {items.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">🍽️</div>
                  <p className={`text-xl ${isDark ? 'text-gray-300' : 'text-gray-500'}`}>
                    Cardápio vazio! Adicione alguns itens deliciosos
                  </p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {items.map(item => (
                    <div key={item.id} className={`
                      flex items-center justify-between p-4 rounded-xl transition-all duration-300 hover:scale-[1.02]
                      ${isDark 
                        ? 'bg-gray-600 hover:bg-gray-550 border border-gray-500' 
                        : 'bg-white hover:bg-gray-50 shadow-md hover:shadow-lg'
                      }
                    `}>
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{item.emoji}</span>
                        <span className={`font-semibold text-lg ${isDark ? 'text-white' : 'text-gray-700'}`}>
                          {item.name}
                        </span>
                      </div>
                      
                      <button
                        onClick={() => deleteItem(item)}
                        className="flex items-center gap-2 bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 hover:scale-105"
                      >
                        <Trash2 className="w-4 h-4" />
                        Remover
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Instructions */}
            <div className={`mt-8 rounded-xl p-6 border-l-4 ${isDark ? 'bg-blue-900/30 border-blue-400 text-blue-200' : 'bg-blue-50 border-blue-400 text-blue-800'}`}>
              <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
                <Info className="w-5 h-5" />
                Como testar este toast fofo:
              </h3>
              <div className="space-y-2 text-sm">
                <p>🍴 <strong>Adicionar Item:</strong> Adiciona comida aleatória com toast de sucesso</p>
                <p>🗑️ <strong>Remover Item:</strong> 75% sucesso, 25% erro (o chef pode não deixar!)</p>
                <p>⚠️ <strong>Mostrar Aviso:</strong> Toast de warning com ação</p>
                <p>💖 <strong>Toasts Especiais:</strong> Sequência de toasts diferentes e fofos</p>
                <p>🌙 <strong>Tema:</strong> Alterne entre claro e escuro</p>
                <p>⏱️ <strong>Auto-close:</strong> 5 segundos com barra de progresso</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Toast Container */}
      <ToastContainer toasts={toasts} onClose={closeToast} isDark={isDark} />
    </div>
  );
};

export default ToastDemo;
