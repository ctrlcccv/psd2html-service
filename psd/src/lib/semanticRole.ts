import type { Bounds, LayerType, SemanticRole } from '../types/layout';

interface SemanticInput {
  name: string;
  type: LayerType;
  bounds: Bounds;
  documentWidth: number;
  documentHeight: number;
  textContent?: string;
  childCount?: number;
}

const headerWords = ['header', 'gnb', 'nav', 'menu', 'top', '상단', '헤더', '네비'];
const heroWords = ['hero', 'kv', 'visual', 'main', '메인', '비주얼', '히어로'];
const titleWords = ['title', 'headline', 'heading', '타이틀', '제목'];
const subtitleWords = ['subtitle', 'sub title', 'desc', 'description', 'copy', '서브', '설명'];
const buttonWords = ['button', 'btn', 'cta', 'more', 'submit', '버튼', '신청', '보기', '구매'];
const iconWords = ['icon', 'ico', 'symbol', '아이콘'];
const cardWords = ['card', 'box', 'panel', 'tile', '카드', '박스'];
const backgroundWords = ['bg', 'background', 'back', '배경'];
const imageWords = ['image', 'img', 'photo', 'thumb', 'picture', '이미지', '사진', '썸네일'];

export function inferSemanticRole(input: SemanticInput): SemanticRole {
  const name = normalize(input.name);
  const text = normalize(input.textContent ?? '');
  const combined = `${name} ${text}`;
  const { bounds, documentHeight, documentWidth, type } = input;

  if (hasAny(combined, headerWords)) return 'header';
  if (hasAny(combined, heroWords)) return 'hero';
  if (hasAny(combined, buttonWords)) return 'button';
  if (hasAny(combined, iconWords)) return 'icon';
  if (hasAny(combined, cardWords)) return 'card';
  if (hasAny(combined, backgroundWords)) return 'background';
  if (hasAny(combined, imageWords)) return 'image';
  if (hasAny(combined, titleWords)) return 'title';
  if (hasAny(combined, subtitleWords)) return 'subtitle';

  const area = bounds.width * bounds.height;
  const documentArea = documentWidth * documentHeight || 1;
  const widthRatio = bounds.width / Math.max(documentWidth, 1);
  const heightRatio = bounds.height / Math.max(documentHeight, 1);
  const yRatio = bounds.y / Math.max(documentHeight, 1);
  const textLength = (input.textContent ?? '').trim().length;

  if (yRatio < 0.12 && widthRatio > 0.5 && (type === 'group' || input.childCount)) return 'header';
  if (yRatio < 0.38 && widthRatio > 0.55 && heightRatio > 0.16) return 'hero';
  if ((type === 'image' || type === 'shape') && area / documentArea > 0.7) return 'background';
  if (type === 'text' && bounds.height >= 38 && textLength <= 80) return 'title';
  if (type === 'text' && textLength > 80) return 'subtitle';
  if (type === 'shape' && bounds.width >= 80 && bounds.width <= 360 && bounds.height >= 28 && bounds.height <= 90) {
    return 'button';
  }
  if (type === 'image') return 'image';
  if (type === 'text') return 'text';
  if (type === 'group' && (input.childCount ?? 0) > 0) return 'section';

  return 'unknown';
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[_-]+/g, ' ').trim();
}

function hasAny(value: string, words: string[]) {
  return words.some((word) => value.includes(word));
}
