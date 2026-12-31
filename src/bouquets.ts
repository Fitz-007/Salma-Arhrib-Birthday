// The six bouquets and their background words, taken from bouquet-ribbon-slider.html.
import roseImage from "./assets/bouquets/rose.webp";
import tulipImage from "./assets/bouquets/tulip.webp";
import daisyImage from "./assets/bouquets/daisy.webp";
import lavenderImage from "./assets/bouquets/lavender.webp";
import sunflowerImage from "./assets/bouquets/sunflower.webp";
import bluebellImage from "./assets/bouquets/bluebell.webp";

export const bouquets = {
  rose: { word: "Roses", label: "CROCHET ROSES", head: ["MADE", "TO BE", "kept."], line: "A bouquet that never needs water.", made: "Nine roses in cotton yarn", background: "#a63c51", yarn: "#c02a4e", image: roseImage },
  tulip: { word: "Tulips", label: "CROCHET TULIPS", head: ["SPRING", "ALL", "year."], line: "Soft stems that open every day.", made: "Five tulips in cotton yarn", background: "#f7d3d2", yarn: "#ec8fa4", image: tulipImage },
  daisy: { word: "Daisies", label: "CROCHET DAISIES", head: ["SUNDAY", "IN A", "stitch."], line: "Five daisies for slow mornings.", made: "Five daisies in cotton yarn", background: "#f3e6cf", yarn: "#aebb90", image: daisyImage },
  lavender: { word: "Lavender", label: "CROCHET LAVENDER", head: ["A CALM", "TO", "hold."], line: "A quiet violet, worked by hand.", made: "Tall stems in cotton yarn", background: "#7568a2", yarn: "#c4aef0", image: lavenderImage },
  sunflower: { word: "Sunny", label: "CROCHET SUNFLOWERS", head: ["LIGHT", "ALL", "winter."], line: "Three suns for a north window.", made: "Three blooms in cotton yarn", background: "#f0d9a0", yarn: "#e3a433", image: sunflowerImage },
  bluebell: { word: "Bluebells", label: "CROCHET BLUEBELLS", head: ["A WOOD", "IN", "blue."], line: "Small bells from a shaded path.", made: "Eight bells in cotton yarn", background: "#c5cfea", yarn: "#6a92e0", image: bluebellImage },
};
