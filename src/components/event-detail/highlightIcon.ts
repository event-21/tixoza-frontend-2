// Organizers type highlights as free text ("After-party", "Finisher medal"), so the icon is picked from the words.
import {
  Accessibility, AudioLines, Award, Baby, BadgeCheck, Bot, Brain, Brush, Camera, CarFront, Clapperboard, Clock, Code, Coffee,
  Compass, Disc3, Drama, Dumbbell, Flame, Flower2, Footprints, Gamepad2, Gift, GraduationCap, Guitar, Hand, Handshake, Headphones,
  Languages, Laugh, Lightbulb, Medal, MessagesSquare, Mic, MicVocal, MonitorPlay, Moon, Mountain, Music, Palette, PartyPopper, Popcorn,
  Presentation, Scissors, Shirt, Snowflake, Sparkles, Star, Store, Sunset, Tent, Ticket, Timer, TreePalm, Trees, Trophy, Users,
  UtensilsCrossed, Volleyball, Waves, Wifi, Wine, type LucideIcon,
} from "lucide-react";

/** First match wins, so specific words sit above general ones ("Light show" above "show", "Food stalls" above "stalls"). */
const RULES: [RegExp, LucideIcon][] = [
  [/gaming|\bgames?\b|esport|free.?play/, Gamepad2],
  // Party and music
  [/after.?part(y|ies)|countdown|celebrat|\bpart(y|ies)\b|social night/, PartyPopper],
  [/\bdjs?\b|techno|\bedm\b/, Disc3],
  [/headphone/, Headphones],
  [/open.?mic|sing(er|ing)|vocal|qawwali|karaoke|original songs/, MicVocal],
  [/sound bath|sound system|\baudio\b/, AudioLines],
  [/\bbands?\b|guitar|acoustic|sitar|unplugged/, Guitar],
  // Awards before "final" and "contest" subjects
  [/medal|finisher/, Medal],
  [/certificate/, GraduationCap],
  [/award|best.?dressed/, Award],
  [/prize|trophy|champion(ship)?s?\b(?! teacher)|\bfinals?\b|battles?\b|contest|competition|tournament/, Trophy],
  [/gift|goodie|goody|giveaway|freebie|merch/, Gift],
  // Food and drink
  [/coffee|latte|brew|\bchai\b|\btea\b|caf[eé]/, Coffee],
  [/wine|\bbars?\b|beer|cocktail|mocktail|drinks?\b|beverage|vineyard/, Wine],
  [/popcorn|snack/, Popcorn],
  [/grill|\bbbq\b|barbe|bonfire|\bfire\b/, Flame],
  [/food|meals?\b|dinner|lunch|breakfast|cheese|dining|cuisine|cooking|culinary|\bveg\b|thali|buffet|refreshment|tasting/, UtensilsCrossed],
  // Talks and tech
  [/robot|\bai\b/, Bot],
  [/hackathon|coding|\bcode\b|developer/, Code],
  [/investor|network|meet.?ups?\b/, Handshake],
  [/panel|q ?& ?a|discussion|crowd work/, MessagesSquare],
  [/speaker|talks?\b|keynote|session|lecture|seminar/, Presentation],
  [/student|teacher|mentor|beginner|first.?timer|expert|training|workshop|masterclass|course/, GraduationCap],
  [/\bdemos?\b|screen|\bled\b/, MonitorPlay],
  [/\btips\b|basics|experiment|science/, Lightbulb],
  // Arts and stage
  [/comedian|comic|comedy|stand.?up/, Laugh],
  [/photo|camera|selfie/, Camera],
  [/film|movie|cinema/, Clapperboard],
  [/theat(re|er)|\bplay\b|\bacts?\b|\bcast\b|scene|drama|ballet/, Drama],
  [/\bcaster|commentary|host(ed)?\b|anchor/, Mic],
  [/designer|tailor/, Scissors],
  [/runway|fashion|costume|\bcoat\b|dress|catwalk/, Shirt],
  [/pottery|hand.?build|wheel|hands.?on|make your own/, Hand],
  [/\bcrafts?\b|paint/, Brush],
  [/artists?\b|\barts?\b|exhibit|gallery/, Palette],
  // Wellness, sport and outdoors
  [/yoga|wellness|\bspa\b/, Flower2],
  [/meditat|mindful/, Brain],
  [/warm.?up|fitness|workout/, Dumbbell],
  [/timing/, Timer],
  [/\d ?k\b(?! ?(attendee|people|fans))|\brun\b|marathon|walks?\b/, Footprints],
  [/match|cricket|football|sports?\b/, Volleyball],
  [/camp/, Tent],
  [/trek|hik(e|ing)|mountain|ridge/, Mountain],
  [/safari|\btours?\b|guided/, Compass],
  [/sunset|sunrise|sundowner/, Sunset],
  [/courtyard|garden|outdoor|\bparks?\b/, Trees],
  [/beach|palm/, TreePalm],
  [/lake|river|pool|\bsea\b/, Waves],
  // Venue and practical
  [/air.?(con|cool)|\ba\/?c\b|snow|winter/, Snowflake],
  [/parking|valet/, CarFront],
  [/wi.?fi/, Wifi],
  [/wheelchair|accessib/, Accessibility],
  [/\bkids?\b|child|famil|all ages/, Baby],
  [/hindi|english|gujarati|marathi|punjabi|tamil|language/, Languages],
  [/\bvips?\b|meet (the|your)|celebrity|exclusive/, Star],
  [/verified|safe|secur/, BadgeCheck],
  [/light|laser|lantern|firework/, Sparkles],
  [/stall|market|shopping|vendor|\bexpo\b/, Store],
  [/late.?night|midnight|overnight/, Moon],
  // General words last
  [/danc(e|er|ing)|garba|dandiya|music|songs?\b|\bhits\b|orchestra|tabla|\bdhol|folk|concert|performance/, Music],
  [/stage|runway|live/, Mic],
  [/hours?\b|minutes?\b|\bdays?\b|\bnights?\b|evening/, Clock],
  [/entry|ticket|pass(es)?\b|seat/, Ticket],
  [/group|teams?\b|crew|crowd|people|performer|communit|batch|fan/, Users],
];

export function highlightIcon(title: string): LucideIcon {
  const text = title.toLowerCase();
  return RULES.find(([words]) => words.test(text))?.[1] ?? Sparkles;
}
