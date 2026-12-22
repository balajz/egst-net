# 22 — Echolalia and the EEG workbench

**Research proposal · 22 December 2026**

Can a reviewer use a conversation transcript to identify when a child echoes another speaker?
The strongest starting point for this project is **reviewing possible immediate echoes in
speaker-labelled transcripts**. The existing resting EEG records brain activity. It lacks the
spoken words and speaker turns needed to establish who repeated whom.

## 1. What a reviewer would look for

Echolalia means repeating speech heard from another person. Two questions help describe an echo.

- **When did it occur?** An immediate echo follows the source closely. A delayed echo may draw on
  a conversation or programme heard much earlier, so its source may be missing from the transcript.
- **How closely did it match?** An exact echo preserves the wording. A modified (mitigated) echo
  changes part of it. A child repeating their own words is a separate observation, called self-repetition.

An echo can help a child respond, process language or take a conversational turn. The words alone
cannot establish the child's intent or an autism diagnosis.
[Luyster et al., *Autism & Developmental Language Impairments*](https://pmc.ncbi.nlm.nih.gov/articles/PMC9620674/)

## 2. What the studies support

| Approach | Evidence | Implication for this project |
|---|---|---|
| Human review | Trained observers have examined recordings and transcripts to identify echoes and interpret their function in context. [Luyster et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC9620674/) | Keep the surrounding exchange available so the reviewer can recognise prompted imitation and ordinary conversational replies. |
| Word-sequence matching | Van Santen et al. analysed assessment transcripts from 111 children aged 4–8. They measured how much of a child's speech repeated the examiner or the child’s own earlier speech. [*Autism Research*, 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC3808497/) | Speaker labels and turn order make the source of a repeated phrase traceable. Group differences alone cannot establish the meaning of an individual match. |
| Language models and similarity measures | Beccaria et al. studied French and Dutch conversations. Direct repetitions were harder to detect than self-repetitions. BERT outperformed similarity measures on direct repetitions. [RaPID workshop at LREC, 2026](https://discovery.ucl.ac.uk/id/eprint/10227677/) | Evidence about self-repetition cannot establish how well a method detects a child echoing another speaker. Language and conversational setting also matter. |
| Acoustic classification | Amiriparian et al. studied recordings of 15 Serbian children interacting with a robot. Human annotators identified speakers before the researchers evaluated a neural network on four vocalisation classes. [Interspeech, 2018](https://www.isca-archive.org/interspeech_2018/amiriparian18_interspeech.pdf) | Audio preserves pitch and timing. This study leaves open how reliably a single microphone and automatic speaker identification would handle a natural conversation. |

### Related IEEE research

Two IEEE studies address broader questions that matter when choosing inputs. One examined
acoustic and linguistic features in English and Hindi child–partner conversations for autism
identification. The other combined sound, speech and video for autism-related behaviour
recognition. Neither paper establishes how accurately the proposed workbench could flag a
particular echo or infer one from resting EEG.
[IEEE Transactions on Artificial Intelligence](https://ieeexplore.ieee.org/abstract/document/10631161) ·
[IEEE Transactions on Multimedia](https://ieeexplore.ieee.org/abstract/document/10812841)

## 3. How this could fit the workbench

A future **Speech Observations** section could present the source and reply together alongside
the EEG report. Consider this illustrative exchange.

| Speaker | Words |
|---|---|
| Adult | Would you like some water? |
| Child | Would you like some water? |

The reviewer could record a possible immediate echo and check what came before it. If the adult
had asked the child to practise the question, the same words could reflect a prompted exercise.
If the speaker labels are uncertain, the reviewer needs to verify them before attributing an echo.

An existing labelled transcript is sufficient for this review. Starting from a single microphone
would add two tasks, transcribing the words and identifying who spoke when (speaker diarisation).
Someone would still need to map the speaker labels to the adult and child. The proposed observation
would have no weight in the EEG screening score or abstention decision.

## 4. Available data and open questions

- **IEEE-121.** The project's [primary EEG cohort](11_Data_and_Information_Flow.md) provides
  recordings and participant labels. The documented inputs contain no conversational turns
  or annotations identifying echoes.
- **TalkBank.** The English Nadig corpus lists parent–child free-play transcripts and its
  citation requirements. It is a candidate source for reviewing conversations. The catalogue
  does not establish that individual echoes have been labelled or that participants have matching
  EEG recordings. [ASDBank English Nadig corpus](https://talkbank.org/asd/access/English/Nadig.html)
- **Healthy Brain Network.** The study describes audio and video collected during film retelling
  and follow-up questions. Access to both speakers' turns, echo annotations and overlap with the
  project's EEG participants remain unverified. [Alexander et al., *Scientific Data*, 2017](https://www.nature.com/articles/sdata2017181)

The first research question is whether independent reviewers agree on which exchanges contain
direct echoes, including ambiguous and prompted cases. A claim that speech observations improve
EEG screening would additionally require paired observations and EEG from the same children,
with evaluation on participants held out from model development.
