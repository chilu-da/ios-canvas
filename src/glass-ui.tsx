import { Component, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { GlassButton } from './components/liquid-glass/glass-button';
import {
  GlassDropdownMenu, GlassDropdownMenuContent, GlassDropdownMenuItem,
  GlassDropdownMenuSeparator, GlassDropdownMenuTrigger,
} from './components/liquid-glass/glass-dropdown-menu';
import { GlassLayer } from './components/liquid-glass/glass-layer';
import { GlassTabs } from './components/liquid-glass/glass-tabs';
import { SURFACE_CARD } from './components/liquid-glass/glass-popup';

// The popup's real card optics, using the engine's documented rounded Glisse bezel.
const previewGlisseOptics = {...SURFACE_CARD.optics, bendMode:'bezel' as const, refraction:2, dispersion:.6, rimShine:1};

type Panel = 'canvas' | 'left' | 'right';
type Snapshot = {
  projectId: string;
  projectName: string;
  projects: { id: string; name: string }[];
  panel: Panel;
  previewLenses: {host: HTMLElement; tinted: boolean; system?: boolean}[];
  transitionGlass: {host: HTMLElement; kind: 'shell'|'slide'}[];
};
type ToolbarBridge = {
  getSnapshot(): Snapshot;
  subscribe(callback: () => void): () => void;
  chooseProject(id: string): void;
  createProject(): void;
  importProject(): void;
  exportProject(): void;
  openPrompt(): void;
  play(trigger?: HTMLElement): void;
  setPanel(panel: Panel): void;
};

function Icon({ name }: {name: 'down' | 'export' | 'play' | 'check' | 'plus'}) {
  const paths = {
    down: 'm6 9 6 6 6-6',
    export: 'M12 16V3m-4 4 4-4 4 4M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6',
    play: 'm9 5 12 7-12 7z',
    check: 'm5 12 4 4 10-10',
    plus: 'M12 5v14M5 12h14',
  };
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill={name==='play'?'currentColor':'none'} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

function RootBoundary({ children }: { children: ReactNode }) {
  return <ToolbarErrorBoundary>{children}</ToolbarErrorBoundary>;
}

class ToolbarErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { delete document.documentElement.dataset.irisGlass; }
  render() { return this.state.failed ? null : this.props.children; }
}

function Toolbar({ bridge, hosts }: { bridge: ToolbarBridge; hosts: HTMLElement[] }) {
  const state = useSyncExternalStore(bridge.subscribe, bridge.getSnapshot);
  useEffect(() => {
    document.documentElement.dataset.irisGlass = 'ready';
    return () => { delete document.documentElement.dataset.irisGlass; };
  }, []);
  const [projectHost, actionHost, panelHost, zoomHost] = hosts;
  return <>
    {createPortal(
      <GlassDropdownMenu>
        <GlassDropdownMenuTrigger className="iris-project-trigger" aria-label={`プロジェクト: ${state.projectName}`}>
          <span className="iris-project-label">{state.projectName}</span><Icon name="down" />
        </GlassDropdownMenuTrigger>
        <GlassDropdownMenuContent className="iris-menu" sideOffset={7}>
          {state.projects.map(project => <GlassDropdownMenuItem key={project.id} onSelect={() => bridge.chooseProject(project.id)}>
            <span className="iris-menu-name">{project.name}</span>
            {project.id === state.projectId && <Icon name="check" />}
          </GlassDropdownMenuItem>)}
          <GlassDropdownMenuSeparator />
          <GlassDropdownMenuItem onSelect={bridge.createProject}><Icon name="plus" />新規プロジェクト</GlassDropdownMenuItem>
          <GlassDropdownMenuItem onSelect={bridge.importProject}>JSONを開く</GlassDropdownMenuItem>
        </GlassDropdownMenuContent>
      </GlassDropdownMenu>, projectHost)}
    {createPortal(<>
      <GlassDropdownMenu>
        <GlassDropdownMenuTrigger className="iris-glass-command" aria-label="書き出す">
          <Icon name="export" /><span className="action-label">書き出す</span>
        </GlassDropdownMenuTrigger>
        <GlassDropdownMenuContent className="iris-menu" align="end" sideOffset={7}>
          <GlassDropdownMenuItem onSelect={bridge.exportProject}>プロジェクトを書き出す</GlassDropdownMenuItem>
          <GlassDropdownMenuItem onSelect={bridge.openPrompt}>実装プロンプト</GlassDropdownMenuItem>
        </GlassDropdownMenuContent>
      </GlassDropdownMenu>
      <GlassButton material="tinted" className="iris-glass-command iris-preview-command" size="sm" pull={false} iconPosition="start" icon={<Icon name="play" />} aria-label="プレビュー" onClick={event=>bridge.play(event.currentTarget)}>
        <span className="action-label">プレビュー</span>
      </GlassButton>
    </>, actionHost)}
    {createPortal(
      <GlassTabs<Panel> className="iris-panel-tabs" size="sm" aria-label="編集パネル" value={state.panel}
        onValueChange={bridge.setPanel} options={[
          { value: 'left', label: '画面・部品' },
          { value: 'canvas', label: 'キャンバス' },
          { value: 'right', label: 'プロパティ' },
        ]} />, panelHost)}
    {createPortal(<GlassLayer material="clear" tint={0.18} blur={0.45} swell={false} pull={false} />, zoomHost)}
    {state.previewLenses.map(({ host, tinted, system }, index) => createPortal(
      <GlassLayer material={tinted ? 'tinted' : 'clear'} tint={system ? .35 : .25} blur={system ? 4 : .35}
        optics={system ? previewGlisseOptics : undefined} swell={false} pull={false} />,
      host, String(index)))}
    {state.transitionGlass.map(({host,kind})=>createPortal(
      <GlassLayer {...SURFACE_CARD} material="clear" optics={previewGlisseOptics}
        live={false} restHeight={64} backdrop={kind==='slide'?'.preview-frame':undefined}
        swell={false} pull={false} except=".preview-glass-surface" />,
      host, 'preview-glass-'+kind))}
  </>;
}

export function attachGlassToolbar(bridge: ToolbarBridge) {
  const ids = ['iris-glass-project', 'iris-glass-actions', 'iris-glass-panels', 'iris-glass-zoom'];
  const hosts = ids.map(id => document.getElementById(id));
  const root = document.getElementById('iris-glass-root');
  if (!root || hosts.some(host => !host)) return;
  createRoot(root).render(<RootBoundary><Toolbar bridge={bridge} hosts={hosts as HTMLElement[]} /></RootBoundary>);
}

export { newPreviewMorph, stepPreviewMorph, stepPreviewSlide, animatePreviewMorph, animatePreviewSlide } from './canvas-motion';
