import React, { memo, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Stage } from './kit/stage';
import { Window, Text } from './kit/window';
import { Row } from './kit/parts/Row';
import { Roll } from './kit/motion/Roll';
import { tourFormMarkup } from '../introTourScene.js';
import './intro-demo.css';

const TITLES = ['Sunday collection', 'Bezier Vessel', 'Cast Form', 'Sunday mug', 'Your projects'];
const INITIAL = { story: 0, amount: 0, chosen: false, saved: false };
const POSTER = { story: -1, amount: 1, chosen: true, saved: true };

const Form = memo(function Form({ shape = 'mug', amount = 1, mold = false, className = '' }) {
    return <svg className={`ceramic-form ${className}`} viewBox="180 0 440 310" aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: tourFormMarkup(shape, amount, mold) }} />;
});

function IntroDemo({ channel }) {
    const [step, setStep] = useState(channel.step);
    const readTheme = () => (document.body.dataset.mode || document.documentElement.dataset.mode) === 'light' ? 'light' : 'dark';
    const [theme, setTheme] = useState(readTheme);
    useEffect(() => {
        channel.update = setStep;
        const observer = new MutationObserver(() => setTheme(
            (document.body.dataset.mode || document.documentElement.dataset.mode) === 'light' ? 'light' : 'dark'));
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });
        observer.observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
        return () => { channel.update = null; observer.disconnect(); };
    }, [channel]);

    // One stable script and one window across all five user-paced steps.
    // A pending old gesture finishes over retained targets; it cannot change
    // the new scene. At rest this waits for an event, with no polling timer.
    const script = useMemo(() => async (a) => {
        let played = -1;
        while (!a.signal.aborted) {
            const n = channel.step;
            if (n === played) {
                await new Promise(resolve => {
                    const done = () => { channel.wake = null; a.signal.removeEventListener('abort', done); resolve(); };
                    channel.wake = done;
                    a.signal.addEventListener('abort', done, { once: true });
                });
                continue;
            }
            played = n;
            const current = () => n === channel.step && !a.signal.aborted;
            await a.set({ story: n, amount: 0, chosen: false, saved: false });
            await a.wait(600);
            if (!current()) continue;
            if (n === 0 || n === 1) {
                a.mark('choose-form');
                await a.click(n === 0 ? 'collection-mug' : 'profile');
                if (!current()) continue;
                await a.set({ chosen: true, amount: 1 });
            } else if (n === 2) {
                a.mark('open-mold');
                await a.click('split');
                if (!current()) continue;
                await a.set({ chosen: true });
            } else if (n === 3) {
                await a.move({ at: 'belly', x: 0.35, y: 0.5 });
                if (!current()) continue;
                a.mark('reshape');
                await a.drag({ at: 'belly', x: 0.8, y: 0.5 }, (_at, _from, t) => {
                    if (current()) a.put({ amount: t });
                }, { duration: 1250, cursor: 'preserve', path: (t, from, to) => ({ x: from.x + (to.x - from.x) * t, y: from.y }) });
            } else {
                a.mark('save-project');
                await a.click('save');
                if (!current()) continue;
                await a.set({ saved: true, amount: 1 });
            }
            if (!current()) continue;
            await a.move({ at: `rest-${n}`, x: 0.5, y: 0.5 });
            a.mark('payoff');
            await a.wait(2200);
        }
    }, [channel]);

    return <Stage width={816} height={340} compact={{ below: 600, width: 358, height: 286 }}
        className="ceramics-demo" theme={theme} fidelity="realistic" initial={INITIAL} poster={POSTER}
        script={script} play="once" cursor={{ at: { x: 760, y: 300 }, idle: 700, style: 'arrow' }}
        tokens={{ '--ss-font': 'var(--dk-font)', '--ss-surface': 'var(--dk-glass-bg)', '--ss-chrome': 'var(--dk-glass-bg)',
            '--ss-canvas': 'var(--dk-page-bg)', '--ss-text-strong': 'var(--dk-text-root)', '--ss-text': 'var(--dk-text-label)',
            '--ss-line': 'var(--dk-border)', '--ss-radius-md': 'var(--dk-radius)' }}>
        {(s, _rect, layout) => <div className="ceramics-picture" data-step={step} data-ready={s.story === step || s.story === -1}>
            <Window title={TITLES[step]} className="ceramics-window" lights="grey"
                toolbar={<span className="demo-file">File</span>}>
                <div className="demo-workspace">
                    <div className="demo-collection demo-layer" data-visible={step === 0}>
                        <div className="demo-collection-item"><Form shape="plate" /><span>Plate</span></div>
                        <div className="demo-collection-item"><Form shape="bowl" /><span>Bowl</span></div>
                        <div className="demo-collection-item" data-target="collection-mug" data-cursor="pointer" data-chosen={s.chosen}>
                            <Form amount={1} /><span>Mug</span></div>
                        <div className="demo-caption" data-target="rest-0" />
                    </div>
                    <div className="demo-form-view demo-layer" data-visible={step === 1}>
                        <Form shape="bezier" className="demo-main-form" />
                        <svg className="demo-profile" viewBox="0 0 100 220" data-target="profile" data-cursor="crosshair">
                            <path d="M22 206L22 194C22 150 18 115 26 76S54 26 76 14" />
                            {[ [22,194], [23,124], [30,65], [76,14] ].map(([x,y]) => <circle key={y} cx={x} cy={y} r="3" />)}
                        </svg>
                        <div className="demo-caption" data-target="rest-1" />
                    </div>
                    <div className="demo-form-view demo-layer demo-casting" data-visible={step === 2}>
                        <Form amount={1} className="demo-main-form" />
                        <div className="demo-mold-wrap" data-open={s.chosen}><Form amount={1} mold className="demo-main-form" /></div>
                        <div className="demo-caption" data-target="rest-2" />
                    </div>
                    <div className="demo-form-view demo-layer" data-visible={step === 3}>
                        <Form amount={s.amount} className="demo-main-form" />
                        <div className="demo-caption" data-target="rest-3" />
                    </div>
                    <div className="demo-projects demo-layer" data-visible={step === 4}>
                        <div className="demo-project-card" data-saved={s.saved}>
                            <Form amount={1} /><div><Text>Sunday mug</Text><span>Dinnerware Set</span></div>
                        </div>
                        <div className="demo-project-card demo-project-secondary"><Form shape="bezier" /><div><Text>Studio vase</Text><span>Bezier Vessel</span></div></div>
                        <div className="demo-caption" data-target="rest-4" />
                    </div>
                </div>
            </Window>

            <section className="demo-controls" data-compact={layout === 'compact'}>
                <div className="demo-control-layer" data-visible={step === 0}>
                    <Text className="demo-panel-title">Dinnerware Set</Text>
                    <span className="demo-compact-summary">3 pieces, one style</span>
                    <Row title={<Text>Items</Text>} meta={<Text>3</Text>} />
                    <Row title={<Text>Wall thickness</Text>} meta={<Text>3 mm</Text>} />
                    <Row title={<Text>Shared style</Text>} meta={<Text>On</Text>} />
                </div>
                <div className="demo-control-layer" data-visible={step === 1}>
                    <Text className="demo-panel-title">Bezier Vessel</Text>
                    <Row title={<Text>Profile points</Text>} meta={<Text>4</Text>} />
                    <Row title={<Text>Height</Text>} meta={<Text>202 mm</Text>} />
                    <div className="demo-result"><Roll>{s.chosen ? 'Profile revolved' : 'Edit the profile'}</Roll></div>
                </div>
                <div className="demo-control-layer" data-visible={step === 2}>
                    <Text className="demo-panel-title">Cast Form</Text>
                    <Row title={<Text>Wall pieces</Text>} meta={<Text>3 + base</Text>} />
                    <Row title={<Text>Registration keys</Text>} meta={<Text>On</Text>} />
                    <span className="demo-action" data-target="split" data-cursor="pointer"><Roll>{s.chosen ? 'Exploded view' : 'Open the mold'}</Roll></span>
                </div>
                <div className="demo-control-layer" data-visible={step === 3}>
                    <Text className="demo-panel-title">Mug shape</Text>
                    <Row title={<Text>Height</Text>} meta={<Text>90 mm</Text>} />
                    <div className="demo-belly" data-target="belly" data-cursor="resize-ew">
                        <span>Belly</span><span className="demo-number">{Math.round(40 + s.amount * 28)}<span>%</span></span>
                        <i style={{ '--amount': `${32 + s.amount * 48}%` }} />
                    </div>
                    <Row title={<Text>Wall thickness</Text>} meta={<Text>3 mm</Text>} />
                </div>
                <div className="demo-control-layer" data-visible={step === 4}>
                    <Text className="demo-panel-title">Keep creating</Text>
                    <Row title={<Text>Sunday mug</Text>} subtitle={<Text>Saved on this device</Text>} />
                    <span className="demo-action" data-target="save" data-cursor="pointer"><Roll>{s.saved ? 'Project saved' : 'Save project'}</Roll></span>
                    <Text className="demo-backup">Export a project file to back it up.</Text>
                </div>
            </section>
        </div>}
    </Stage>;
}

export function createIntroDemo(host) {
    const channel = { step: 0, update: null, wake: null };
    let root = null;
    return {
        show(step) {
            channel.step = step;
            if (!root) {
                root = createRoot(host);
                flushSync(() => root.render(<IntroDemo channel={channel} />));
            } else flushSync(() => channel.update?.(step));
            channel.wake?.();
        },
        stop() { root?.unmount(); root = null; }
    };
}
