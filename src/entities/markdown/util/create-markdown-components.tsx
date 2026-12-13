import { AlertOctagon, AlertTriangle, CheckCircle, Info, type LucideIcon } from 'lucide-react';
import React from 'react';
import type { Components, ExtraProps } from 'react-markdown';

import CodeBlock from '../ui/code-block';
import ImageBlock from '../ui/image-block';
import MermaidDiagram from '../ui/mermaid-diagram';

interface HeadingProps extends React.HTMLAttributes<HTMLHeadingElement>, ExtraProps {}

function Heading1({ children, id, node: _node, ...rest }: HeadingProps) {
  return (
    <h1
      id={id}
      className="group border-b-2 border-ink pb-3 pt-16 mb-6 text-[28px] font-bold leading-tight"
      {...rest}
    >
      {children}
    </h1>
  );
}

function Heading2({ children, id, node: _node, ...rest }: HeadingProps) {
  return (
    <h2
      id={id}
      className="group border-b border-rule pb-2 pt-12 mb-5 text-[21px] font-bold leading-snug"
      {...rest}
    >
      {children}
    </h2>
  );
}

function Heading3({ children, id, node: _node, ...rest }: HeadingProps) {
  return (
    <h3 id={id} className="group pt-10 mb-4 text-[17px] font-bold leading-snug" {...rest}>
      {children}
    </h3>
  );
}

function Heading4({ children, id, node: _node, ...rest }: HeadingProps) {
  return (
    <h4 id={id} className="group pt-7 mb-3 text-[15px] font-semibold leading-snug" {...rest}>
      {children}
    </h4>
  );
}

function Heading5({ children, id, node: _node, ...rest }: HeadingProps) {
  return (
    <h5
      id={id}
      className="group pt-5 mb-3 text-[14px] font-semibold text-ink2 leading-snug"
      {...rest}
    >
      {children}
    </h5>
  );
}

function Heading6({ children, id, node: _node, ...rest }: HeadingProps) {
  return (
    <h6
      id={id}
      className="group pt-4 mb-2 text-[13px] font-semibold text-ink3 tracking-wide leading-snug"
      {...rest}
    >
      {children}
    </h6>
  );
}

interface TableWrapperProps extends React.HTMLAttributes<HTMLTableElement> {
  children: React.ReactNode;
}

function TableWrapper({ children, className = '', ...rest }: TableWrapperProps) {
  return (
    <div
      role="region"
      aria-label="표 영역"
      tabIndex={0}
      className="my-6 overflow-x-auto rounded-md border border-rule bg-bg"
    >
      <table className={`min-w-full divide-y divide-rule ${className}`} {...rest}>
        {React.Children.map(children, (child) => {
          if (React.isValidElement<React.HTMLAttributes<HTMLTableSectionElement>>(child)) {
            if (child.type === 'thead') {
              return React.cloneElement(child, {
                className: [child.props.className, 'bg-bg2'].filter(Boolean).join(' '),
              } as React.HTMLAttributes<HTMLTableSectionElement>);
            }
            if (child.type === 'tbody') {
              return React.cloneElement(child, {
                className: [child.props.className, 'divide-y divide-rule bg-bg']
                  .filter(Boolean)
                  .join(' '),
              } as React.HTMLAttributes<HTMLTableSectionElement>);
            }
          }
          return child;
        })}
      </table>
      <style>{`
        table th {
          padding: 0.75rem 1rem;
          text-align: left;
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--ink);
        }
        table td {
          padding: 0.75rem 1rem;
          font-size: 0.875rem;
          color: var(--ink2);
        }
      `}</style>
    </div>
  );
}

interface BlockquoteProps {
  children?: React.ReactNode;
}

type CalloutType = 'INFO' | 'WARNING' | 'DANGER' | 'SUCCESS';

interface CalloutConfig {
  icon: LucideIcon;
  bgColor: string;
  iconColor: string;
  borderColor: string;
}

const CALLOUT_CONFIGS: Record<CalloutType, CalloutConfig> = {
  INFO: {
    icon: Info,
    bgColor: 'bg-bg2',
    iconColor: 'text-ink3',
    borderColor: 'border-rule',
  },
  WARNING: {
    icon: AlertTriangle,
    bgColor: 'bg-bg2',
    iconColor: 'text-ink2',
    borderColor: 'border-rule',
  },
  DANGER: {
    icon: AlertOctagon,
    bgColor: 'bg-bg2',
    iconColor: 'text-ink',
    borderColor: 'border-ink',
  },
  SUCCESS: {
    icon: CheckCircle,
    bgColor: 'bg-bg2',
    iconColor: 'text-ink3',
    borderColor: 'border-rule',
  },
};

// Split only the marker's first line; retain the React structure on both sides.
function splitCalloutLine(
  children: React.ReactNode
): [React.ReactNode[], React.ReactNode[], boolean] {
  const title: React.ReactNode[] = [];
  const body: React.ReactNode[] = [];
  let foundBreak = false;
  for (const child of React.Children.toArray(children)) {
    if (foundBreak) {
      body.push(child);
    } else if (typeof child === 'string' && child.includes('\n')) {
      const index = child.indexOf('\n');
      title.push(child.slice(0, index));
      body.push(child.slice(index + 1));
      foundBreak = true;
    } else if (React.isValidElement(child) && child.type === 'br') {
      foundBreak = true;
    } else if (React.isValidElement<{ children?: React.ReactNode }>(child)) {
      const [nestedTitle, nestedBody, hasBreak] = splitCalloutLine(child.props.children);
      title.push(hasBreak ? React.cloneElement(child, {}, nestedTitle) : child);
      if (hasBreak) {
        body.push(React.cloneElement(child, {}, nestedBody));
        foundBreak = true;
      }
    } else {
      title.push(child);
    }
  }
  return [title, body, foundBreak];
}

function parseCallout(children: React.ReactNode): {
  type: CalloutType;
  title: React.ReactNode;
  content: React.ReactNode;
} | null {
  const blocks = React.Children.toArray(children);
  const firstIndex = blocks.findIndex((child) => typeof child !== 'string' || child.trim() !== '');
  const first = blocks[firstIndex];
  if (!React.isValidElement<{ children?: React.ReactNode }>(first)) return null;
  const inline = React.Children.toArray(first.props.children);
  const text = inline[0];
  if (typeof text !== 'string') return null;
  const marker = /^\[!(INFO|WARNING|DANGER|SUCCESS)\][ \t]*/.exec(text);
  if (!marker) return null;

  const type = marker[1] as CalloutType;
  const [title, body] = splitCalloutLine([text.slice(marker[0].length), ...inline.slice(1)]);
  const hasTitle = title.some((child) => typeof child !== 'string' || child.trim() !== '');
  const hasBody = body.some((child) => typeof child !== 'string' || child !== '');
  return {
    type,
    title: hasTitle ? title : type,
    content: (
      <>
        {hasBody && React.cloneElement(first, {}, body)}
        {blocks.slice(firstIndex + 1)}
      </>
    ),
  };
}

function Blockquote({ children }: BlockquoteProps) {
  const callout = parseCallout(children);

  if (callout) {
    const config = CALLOUT_CONFIGS[callout.type];
    const Icon = config.icon;

    return (
      <div
        role="note"
        className={`my-6 rounded-md border p-4 ${config.bgColor} ${config.borderColor}`}
      >
        <div className="mb-2 flex items-center gap-2">
          <Icon size={20} className={config.iconColor} aria-hidden="true" />
          <p className="font-semibold text-ink">{callout.title}</p>
        </div>
        <div className="text-ink2">{callout.content}</div>
      </div>
    );
  }

  return (
    <blockquote className="my-8 border-l-[3px] border-ink bg-bg2 pl-7 pr-6 py-5 italic text-ink2 text-[15px] leading-[1.9]">
      {children}
    </blockquote>
  );
}

export function createMarkdownComponents(components?: Components, baseUrl?: string): Components {
  return {
    h1: Heading1,
    h2: Heading2,
    h3: Heading3,
    h4: Heading4,
    h5: Heading5,
    h6: Heading6,
    p: ({ children }) => <p className="mb-6 text-[16px] leading-loose text-ink2">{children}</p>,
    ul: ({ children, node: _node, ...rest }) => (
      <ul {...rest} className="mdx-ul mb-6 pl-2 space-y-2 text-ink2">
        {children}
      </ul>
    ),
    ol: ({ children, node: _node, ...rest }) => (
      <ol {...rest} className="mdx-ol mb-6 pl-7 space-y-2 text-ink2">
        {children}
      </ol>
    ),
    li: ({ children, node: _node, ...rest }) => (
      <li {...rest} className="text-[16px] leading-[1.9]">
        {children}
      </li>
    ),
    a: ({ href, children, className, node: _node, ...rest }) => {
      // 앵커 링크 (rehype-autolink-headings가 생성)
      if (typeof className === 'string' && className.includes('anchor')) {
        return (
          <a
            href={href}
            className="mr-2 no-underline text-ink3 opacity-0 transition-opacity group-hover:opacity-70 hover:opacity-100!"
            {...rest}
          >
            {children}
          </a>
        );
      }
      // 일반 링크
      return (
        <a
          href={href}
          className="text-accent-strong underline underline-offset-2 decoration-accent transition-colors hover:text-ink hover:decoration-ink"
        >
          {children}
        </a>
      );
    },
    pre: ({ children }) => {
      // children에서 code 엘리먼트 추출
      const codeElement = React.isValidElement(children) ? children : null;
      const props = codeElement?.props as
        | { className?: string; children?: React.ReactNode }
        | undefined;
      const className = props?.className || '';

      // mermaid 다이어그램 감지
      if (className.includes('language-mermaid')) {
        const codeChildren = props?.children;
        const mermaidCode = typeof codeChildren === 'string' ? codeChildren : '';
        return <MermaidDiagram code={mermaidCode} />;
      }

      // 일반 코드 블록
      return <CodeBlock>{children}</CodeBlock>;
    },
    code: ({ children, className }) => {
      // 코드 블록 내 code는 className이 있음 → 스타일링 없이 통과
      if (className) {
        return <code className={className}>{children}</code>;
      }
      // 인라인 코드
      return (
        <code className="rounded-md bg-bg2 px-1.5 py-0.5 font-mono text-sm text-ink border border-rule">
          {children}
        </code>
      );
    },
    img: ({ src, alt, node }) => (
      <ImageBlock
        src={typeof src === 'string' ? src : ''}
        alt={alt}
        baseUrl={baseUrl}
        inline={node?.properties['data-block'] !== true}
      />
    ),
    table: ({ children, node: _node, ...rest }) => (
      <TableWrapper {...rest}>{children}</TableWrapper>
    ),
    blockquote: ({ children }) => <Blockquote>{children}</Blockquote>,
    ...components,
  };
}
