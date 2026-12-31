const shades = (...pairs) => pairs.map(([petal, vein]) => ({ petal, vein }));

// Each flower has two petal families, a stem color and a pastel lettering palette.
const palettes = {
  daisy: {
    background: "#1C1C1B", stem: "#A8A08A", core: "#0E0B0A",
    text: ["#FFF1CE", "#FBE7EE", "#F4C1D7", "#FFF0B7"],
    primary: shades(["#F4A6C3", "#FFE0ED"], ["#DB709D", "#FFC8DD"], ["#BA527F", "#F6AFCB"]),
    secondary: shades(["#F5D978", "#FFF0B7"], ["#E5B951", "#FFE29A"])
  },
  rose: {
    background: "#21191D", stem: "#AB858F", core: "#210C18",
    text: ["#FFE5EB", "#FFB8CB", "#F17FA8", "#FFD9D6"],
    primary: shades(["#F58EB5", "#FFD6E6"], ["#CF4E80", "#FFB3D0"], ["#A82E60", "#F38FB5"]),
    secondary: shades(["#F8B5A5", "#FFE1C8"], ["#DE7C91", "#FFC0CF"])
  },
  tulip: {
    background: "#211B1C", stem: "#A69580", core: "#291018",
    text: ["#FFF0D9", "#FFC6C4", "#F39CB6", "#FFD5B4"],
    primary: shades(["#FF9EB6", "#FFDAE4"], ["#E87399", "#FFC0D6"], ["#C45480", "#F5A9C7"]),
    secondary: shades(["#FFC09F", "#FFE3C5"], ["#F39B83", "#FFD2AF"])
  },
  lavender: {
    background: "#1C1A25", stem: "#928BAA", core: "#171025",
    text: ["#F5E9FF", "#CEB4FF", "#A6B8F5", "#F1C6F3"],
    primary: shades(["#C7A5F5", "#E9D7FF"], ["#9D7BD4", "#D7BFFF"], ["#7858B1", "#BBA4F0"]),
    secondary: shades(["#A5B8F4", "#D5E3FF"], ["#D69CDD", "#F5D3F5"])
  },
  sunflower: {
    background: "#221D15", stem: "#A79A70", core: "#24150C",
    text: ["#FFF1C2", "#FFD66D", "#FFAC62", "#FFE4A1"],
    primary: shades(["#FFD56B", "#FFF1B4"], ["#EDAD3C", "#FFDD87"], ["#D7842F", "#FFC278"]),
    secondary: shades(["#FFE59B", "#FFF3C5"], ["#F59E5D", "#FFD0A2"])
  },
  bluebell: {
    background: "#171C28", stem: "#8394AE", core: "#10182D",
    text: ["#E5EFFF", "#9DBAFF", "#B9A4F5", "#CDE9FF"],
    primary: shades(["#9CB7FF", "#D3E1FF"], ["#6D91E8", "#B6CFFF"], ["#536FC4", "#9FAFF4"]),
    secondary: shades(["#BBA8F3", "#E0D1FF"], ["#82CAE8", "#C1ECFF"])
  }
};

export function getFloralPalette(theme) {
  return palettes[theme] || palettes.daisy;
}