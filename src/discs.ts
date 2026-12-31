import type { BouquetId } from "./Bouquet";

export type DiscDefinition = {
  id: BouquetId;
  title: string;
  note: string;
  artist?: string;
  year?: number;
  plainCover?: boolean;
  cover?: string;
};

// Add audio to public/music using each disc's id as the filename.
// Fill in artist and year here when you choose the recordings.
export const discs: DiscDefinition[] = [
  { id: "daisy", title: "Mirrors", artist: "Justin Timberlake", year: 2013, note: "For the moments worth reflecting on.", plainCover: true },
  { id: "rose", title: "Irreplaceable", artist: "Beyoncé", year: 2006, note: "For the moments that remind you of your worth.", plainCover: true },
  { id: "tulip", title: "Tebaa’n Tebaa’n", artist: "Sherine", note: "For the melodies that stay with you.", plainCover: true },
  { id: "lavender", title: "Hobbo Ganna", artist: "Sherine", note: "For the melodies that feel like home.", plainCover: true, cover: "/discs/lavender.webp" },
  { id: "sunflower", title: "Memories", artist: "Conan Gray", note: "For the memories that linger.", plainCover: true, cover: "/discs/sunflower.webp" },
  { id: "bluebell", title: "Heather", artist: "Conan Gray", note: "For the feelings a song can hold.", plainCover: true, cover: "/discs/bluebell.webp" },
];
