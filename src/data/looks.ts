import type { Look } from './types';

/** Ngoại hình của những người vừa là tướng của phe này, vừa là chủ tướng địch của phe khác. */
export const LOOKS = {
  taothao: { face: '#f4f1e8', paint: '#17191c', robe: '#8f2230', trim: '#e3b94f', hat: 'scholar', hatColor: '#17191c', beard: 'goatee', beardColor: '#17191c', weapon: 'sword' },
  hahauuyen: { face: '#dba877', paint: '#17191c', robe: '#2d3f5c', trim: '#c7772e', hat: 'helmet', hatColor: '#5c6c78', beard: 'goatee', beardColor: '#17191c', weapon: 'bow', flags: true },
  huachu: { face: '#8c5a3c', paint: '#17191c', robe: '#3d4a63', trim: '#c9d0d0', hat: 'bald', hatColor: '#17191c', beard: 'wild', beardColor: '#17191c', weapon: 'axe' },
  truongcap: { face: '#e9c19a', paint: '#2a4a7a', robe: '#2f4a7a', trim: '#d8dde0', hat: 'helmet', hatColor: '#93a3ad', weapon: 'spear', flags: true },
  tumay: { face: '#e8e2d2', paint: '#4a3a6a', robe: '#2b2f52', trim: '#b8a5d6', hat: 'scholar', hatColor: '#17191c', beard: 'long', beardColor: '#6d6a68', weapon: 'fan' },
  camninh: { face: '#d9a06c', paint: '#c8402b', robe: '#2f5f63', trim: '#f0cf7a', hat: 'cap', hatColor: '#c8402b', weapon: 'halberd', plumes: '#f4ecd2', flags: true },
  thaisutu: { face: '#e9c19a', robe: '#3f6b52', trim: '#e3b94f', hat: 'helmet', hatColor: '#8a959a', beard: 'goatee', beardColor: '#17191c', weapon: 'bow', flags: true },
  tonquyen: { face: '#f1cda6', robe: '#9c2f2a', trim: '#f0cf7a', hat: 'helmet', hatColor: '#e3b94f', beard: 'goatee', beardColor: '#6a3f7a', weapon: 'sword', plumes: '#f0cf7a' },
  bangduc: { face: '#e0a878', paint: '#17191c', robe: '#e6e2d4', trim: '#2b3f63', hat: 'helmet', hatColor: '#dfe6e6', beard: 'goatee', beardColor: '#17191c', weapon: 'guandao', mount: '#efeae0', flags: true },
  dangngai: { face: '#d9a77c', robe: '#5a5560', trim: '#c7772e', hat: 'helmet', hatColor: '#4c4a63', beard: 'long', beardColor: '#6d6a68', weapon: 'spear', flags: true },
  nguydien: { face: '#a5402c', paint: '#17191c', robe: '#3a2c2a', trim: '#d08a3a', hat: 'helmet', hatColor: '#5b2a26', beard: 'wild', beardColor: '#17191c', weapon: 'guandao', flags: true },
  khuongduy: { face: '#f8dcc0', robe: '#dfe7dc', trim: '#2f6b4a', hat: 'helmet', hatColor: '#4e9a82', weapon: 'spear', plumes: '#2f6b4a', flags: true },
  taonhan: { face: '#e9c19a', paint: '#5c6c78', robe: '#2f4a7a', trim: '#e3b94f', hat: 'helmet', hatColor: '#93a3ad', beard: 'goatee', beardColor: '#17191c', weapon: 'shield', flags: true },
  tuhoang: { face: '#e9c19a', robe: '#4a5a6e', trim: '#e6dcc0', hat: 'helmet', hatColor: '#6b7a86', beard: 'goatee', beardColor: '#17191c', weapon: 'axe', flags: true },
  nhactien: { face: '#d9a06c', robe: '#2b3f63', trim: '#c8402b', hat: 'helmet', hatColor: '#93a3ad', beard: 'goatee', beardColor: '#17191c', weapon: 'sword', flags: true },
  vucam: { face: '#e9c19a', robe: '#2b3f63', trim: '#c9d0d0', hat: 'helmet', hatColor: '#6b7a86', beard: 'long', beardColor: '#6d6a68', weapon: 'halberd', flags: true },
  chunghoi: { face: '#f8dcc0', robe: '#3a3560', trim: '#e3b94f', hat: 'scholar', hatColor: '#4a3a6a', weapon: 'sword' },
  quanbinh: { face: '#f1c49a', robe: '#3c7a56', trim: '#e3b94f', hat: 'helmet', hatColor: '#8a959a', weapon: 'guandao', flags: true },
  lubu: { face: '#f8dcc0', paint: '#c8402b', robe: '#6b2f63', trim: '#f0cf7a', hat: 'crown', hatColor: '#e3b94f', weapon: 'halberd', plumes: '#c8402b', mount: '#a4321f', flags: true },
  hoahung: { face: '#c98a5a', paint: '#7c1f16', robe: '#5b2a26', trim: '#d08a3a', hat: 'helmet', hatColor: '#3c3230', beard: 'wild', beardColor: '#3a2418', weapon: 'guandao', flags: true },
  caothuan: { face: '#d9a77c', robe: '#4a3a52', trim: '#b9a36a', hat: 'helmet', hatColor: '#4a4a52', beard: 'goatee', beardColor: '#17191c', weapon: 'shield', flags: true },
  trancung: { face: '#f6d9b4', robe: '#5b3a5e', trim: '#e6dcc0', hat: 'scholar', hatColor: '#3f2a44', beard: 'long', beardColor: '#17191c', weapon: 'fan' },
  tangba: { face: '#b8794c', robe: '#46586b', trim: '#d08a3a', hat: 'cap', hatColor: '#2b3f63', beard: 'wild', beardColor: '#17191c', weapon: 'halberd', flags: true },
  dongtrac: { face: '#dba877', paint: '#7c1f16', robe: '#5b2440', trim: '#e3b94f', hat: 'crown', hatColor: '#e3b94f', beard: 'wild', beardColor: '#2a1c14', weapon: 'sword' },
} satisfies Record<string, Look>;
