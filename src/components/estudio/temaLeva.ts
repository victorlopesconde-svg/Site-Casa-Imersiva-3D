/**
 * Tema do leva com as cores do design system (design-system/tokens.css).
 * O leva não lê variáveis CSS, então repetimos os hex aqui.
 * Botões usam fundo pedra + texto oliva, como o ButtonPill "lightGreen" da referência.
 */
import type { ComponentProps } from 'react';
import type { Leva } from 'leva';

export const temaLeva: ComponentProps<typeof Leva>['theme'] = {
  colors: {
    elevation1: '#e3e1d4', // barra de título, fundo de inputs em hover
    elevation2: '#fbf8f6', // fundo do painel
    elevation3: '#f5eee9', // fundo dos inputs
    accent1: '#5c6e21', // preenchimento de slider, foco
    accent2: '#e3e1d4', // botões
    accent3: '#d9d6c5', // botões em hover
    highlight1: '#a5a593', // texto secundário
    highlight2: '#373f1d', // rótulos
    highlight3: '#373f1d', // valores e texto de botão
    vivid1: '#8f8500',
    folderWidgetColor: '#a5a593',
    folderTextColor: '#373f1d',
    toolTipBackground: '#373f1d',
    toolTipText: '#f5eee9',
  },
  radii: { xs: '2px', sm: '2px', lg: '4px' },
  fonts: {
    sans: 'Inter, "Helvetica Neue", Helvetica, Arial, sans-serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  },
  fontSizes: { root: '11px' },
  sizes: { rootWidth: '320px', controlWidth: '170px' },
  shadows: { level1: 'none', level2: '0 0 0 1px #e3e1d4' },
  fontWeights: { label: '400', folder: '500', button: '500' },
};
