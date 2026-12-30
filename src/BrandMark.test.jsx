import React from 'react';
import {render,cleanup} from '@testing-library/react';
import {afterEach,expect,test} from 'vitest';
import "@testing-library/jest-dom/vitest";
import {readFileSync} from 'node:fs';
import {BrandMark,XG_PATHS} from './BrandMark';
import {themes} from './themes';
afterEach(cleanup);
test('one XG geometry across the live vector and static SVG favicon; exact installed manifest purpose stays separate',()=>{
 const {container}=render(<BrandMark/>),svg=container.querySelector('svg'),favicon=new DOMParser().parseFromString(readFileSync('public/calcxg-mark-v4.svg','utf8'),'image/svg+xml');
 expect(svg).toHaveAttribute('aria-hidden','true');expect(svg).toHaveAttribute('focusable','false');
 for(const [part,d] of Object.entries(XG_PATHS)){expect(svg.querySelector(`[data-xg-part="${part}"]`)?.getAttribute('d')).toBe(d);expect(favicon.querySelector(`[data-xg-part="${part}"]`)?.getAttribute('d')).toBe(d);}
 const html=readFileSync('index.html','utf8');expect(html).toContain('calcxg-mark-v4.svg');expect(html).toContain('calcxg-mark-v4.ico');
 const manifest=JSON.parse(readFileSync('public/manifest.json','utf8'));expect(manifest.start_url).toBe('.');expect(manifest.icons.map(i=>i.purpose)).toEqual(['any','any','maskable']);expect(manifest.icons[2].sizes).toBe('512x512');
});
test('all thirteen exact theme IDs define individual mark material cadence; offscreen suspension and stable non-moving silhouette remain',()=>{
 const css=readFileSync('src/BrandMark.css','utf8');expect(themes).toHaveLength(13);
 for(const t of themes){const rules=css.match(new RegExp('data-look="'+t.id+'"\\] \\.calculator-mark\\{([^}]+)\\}'));expect(rules?.[1]).toContain('--mark-sheen:');expect(rules?.[1]).toContain('--mark-mid:');expect(rules?.[1]).toContain('--mark-cycle:');}
 expect(css).toContain('data-brand-visible=false');expect(css).toContain('animation-play-state:paused!important');expect(css).not.toContain('transform:rotate');expect(css).toContain('.look-option[aria-pressed="true"] .look-preview');
});
