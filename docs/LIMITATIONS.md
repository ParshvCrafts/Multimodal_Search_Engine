# What Interlace is not good at yet

Interlace does well when a search names something you can see: a color, a garment, a fabric, or a photo of one. This page is about the rest. Each point is something I measured or ran into while testing, why it happens, and what I would try next.

## Moods and occasions
"Something to wear to a beach wedding" or "effortless summer look, not too casual" return clothes, but not a convincing set. FashionCLIP was trained on product photos and product titles, so it knows "satin maxi dress" far better than "relaxed but dressed up". The parser has nothing to hold on to either, so no filter narrows the results.
**Next:** rewrite a vague request into two or three concrete searches before retrieval.

## Photos are matched to words, not to other photos
Neither search index contains product photos. Both are built from text, and an uploaded photo is compared with product descriptions in FashionCLIP's shared space. That works better than it sounds: given one of a product's own catalog photos, the exact product is in the top 10 for 99 of 200 random products. It is the first result for only 28 of them. Cut, drape and pattern details that the description leaves out are lost.
**Next:** embed the real product photos. This is the change most likely to improve results. A phone photo of clothes being worn is harder than a studio photo, and I have not measured that case.

## Several typos at once
Each word is corrected alone, against the catalog's vocabulary. "pinc blazr" works. "lepard print cote" does not, because "cote" is one letter from "tote" and nothing looks at the whole phrase.
**Next:** score corrections as a phrase instead of word by word.

## Languages are a dictionary
French, Spanish, German and Italian are translated from a list of fashion words. "Robe rouge" works; a full sentence, or any fifth language, mostly does not.
**Next:** a small multilingual text encoder.

## Little menswear
Only 153 of the 29,971 products are labeled Men (15,214 are Women, the rest Unisex). Menswear searches run out of good answers quickly. This is the dataset, not the ranking.

## Products that look alike
ASOS lists some products more than once, and different products sometimes use nearly the same photo. Exact repeats (same name and color) are dropped. Near-identical photos under different names still appear side by side.
**Next:** compare the photos themselves, which depends on embedding them first.

## "Relevant" is defined narrowly
Nobody has labeled which results a shopper would call good. The [benchmark](BENCHMARK.md) checks the category and color a search asked for, using the catalog's own labels, and says nothing about taste or fit. Its paraphrased queries also helped me find a bug, so they flatter the score a little.
**Next:** 50 to 100 fresh searches, labeled by people.

## It sleeps
The backend runs on a free server that sleeps after 48 idle hours. The first search after that takes 3 to 5 minutes.
