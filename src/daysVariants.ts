import type { BouquetId } from "./Bouquet";

// Wording for the fourth screen, one voice per bouquet. Layouts and effects are in days.css.
export type DaysWords = { kicker: string; title: string; after: [string, string]; hours: [string, string]; minutes: [string, string]; close: [string, string] };

export const daysWords: Record<BouquetId, DaysWords> = {
  daisy: {
    kicker: "Since Monday, 1 January 2007", title: "The world has had you for",
    after: ["I’m grateful for every one of them,", "even all the ones I never got to see."],
    hours: ["Some were heavy.", "I’m so glad you made it through those too."],
    minutes: ["I hope this one", "makes you smile."],
    close: ["Thank you for being here, Salma.", "It’s better with you in it."],
  },
  rose: {
    kicker: "Counting back to where you began", title: "Every one of these led to you,",
    after: ["If I could give you a rose for each,", "you would never see the end of the garden."],
    hours: ["Your heart kept going through every one,", "even the tired ones."],
    minutes: ["Every one had you in it.", "That is my favourite fact."],
    close: ["You are loved, Salma,", "more than a number can say."],
  },
  tulip: {
    kicker: "Growing since January 2007", title: "Look how far you’ve bloomed",
    after: ["Not all at once. A little at a time,", "the way the good things do."],
    hours: ["Spent learning who you are.", "I like who that turned out to be."],
    minutes: ["Small, soft moments.", "May the next one be kind to you."],
    close: ["Keep growing your own way, Salma.", "There’s no hurry."],
  },
  lavender: {
    kicker: "Breathe. Since 1 January 2007", title: "Quietly, you’ve been here",
    after: ["You don’t have to earn a single one.", "Being here was always enough."],
    hours: ["Some loud, many gentle.", "All of them yours."],
    minutes: ["Take this one slowly.", "It’s a good one."],
    close: ["Rest when you need to, Salma.", "You matter on the quiet days too."],
  },
  sunflower: {
    kicker: "Shining since 1 January 2007", title: "The sun has come up for you",
    after: ["And on the grey mornings,", "you brought a little of your own."],
    hours: ["Bright ones and dim ones.", "You still turned toward the light."],
    minutes: ["Still counting.", "Spend this one smiling."],
    close: ["Stay bright, Salma.", "The day is warmer with you in it."],
  },
  bluebell: {
    kicker: "The story so far · from 1 January 2007", title: "Your story is",
    after: ["Some pages were easy, some were not.", "I’m glad you kept turning them."],
    hours: ["Each one written", "in your own hand."],
    minutes: ["The pen is still moving.", "I can’t wait to see what you write."],
    close: ["Here’s to the next page, Salma.", "It’s all yours."],
  },
};
