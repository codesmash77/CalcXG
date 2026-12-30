import React from 'react';
import {render,fireEvent,screen,within,cleanup} from '@testing-library/react';
import {afterEach,expect,test} from 'vitest';
import '@testing-library/jest-dom/vitest';
import SiteFooter,{ExternalMark} from './SiteFooter';
afterEach(cleanup);
test('footer links public creator and offers accurate, keyboard focus-restoring privacy and terms dialogs',()=>{
 const show=HTMLDialogElement.prototype.showModal,close=HTMLDialogElement.prototype.close;
 HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};
 HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new Event('close'))};
 try{
  render(<SiteFooter/>);
  expect(screen.queryByText('© 2026')).not.toBeInTheDocument();
  const creator=screen.getByRole('link',{name:'codesmash77'});expect(creator).toHaveAttribute('href','https://github.com/codesmash77');expect(creator).toHaveAttribute('rel','noopener noreferrer');
  const privacy=screen.getByRole('button',{name:'Privacy'});fireEvent.click(privacy);
  let d=screen.getByRole('dialog',{name:'Privacy'});expect(within(d).getByText(/Your amount and target list are calculated locally/)).toBeInTheDocument();
  expect(within(d).getByText(/standard network request information/)).toBeInTheDocument();
  fireEvent.click(within(d).getByRole('button',{name:'Close'}));expect(privacy).toHaveFocus();
  const terms=screen.getByRole('button',{name:'Terms'});fireEvent.click(terms);
  d=screen.getByRole('dialog',{name:'Terms of use'});expect(within(d).getByText(/delayed by 15 minutes/)).toBeInTheDocument();
  expect(within(d).getByRole('link',{name:'Exchangerate.dev terms'})).toHaveAttribute('href','https://exchangerate.dev/terms');fireEvent.click(within(d).getByRole('button',{name:'Close'}));expect(terms).toHaveFocus();
 }finally{HTMLDialogElement.prototype.showModal=show;HTMLDialogElement.prototype.close=close}
});
test('external-link arrow is an accessible decorative native SVG, not an unsupported font glyph',()=>{
 const {container}=render(<ExternalMark/>);expect(container.querySelector('svg')).toHaveAttribute('aria-hidden','true');expect(container.querySelector('svg path')).not.toBeNull();
});
