import mermaid from 'mermaid';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';

import MermaidDiagram from '../../../src/entities/markdown/ui/mermaid-diagram';
import {
  MERMAID_CONFIG,
  hardenMermaidSvg,
  sanitizeMermaidSvg,
} from '../../../src/entities/markdown/ui/mermaid-diagram';
import { createLocaleInstance } from '../../../src/shared/locale/config';

Object.assign(globalThis, {
  mermaidSecurity: {
    async renderComponent(code: string, locale: string) {
      const i18next = createLocaleInstance(locale === 'ja' ? 'ja' : 'ko');
      const container = document.createElement('div');
      document.body.appendChild(container);
      createRoot(container).render(
        createElement(I18nextProvider, { i18n: i18next }, createElement(MermaidDiagram, { code }))
      );
    },
    async renderDiagram(code: string) {
      mermaid.initialize(MERMAID_CONFIG);
      const { svg } = await mermaid.render('real-mermaid-fixture', code);
      return { original: svg, sanitized: sanitizeMermaidSvg(svg) };
    },
    hardenMermaidSvg,
    sanitizeMermaidSvg,
  },
});
