# Domain: hoard

- **Related:** [ADR-0019](../adr/0019-hobby-data-model.md),
  [ADR-0020](../adr/0020-community-kit-catalog.md),
  [catalog](catalog.md),
  [ADR-0010](../adr/0010-authorization-and-data-ownership.md),
  [Dashboard](../screens/dashboard.md)

## Purpose

The hoard is everything a user owns for the hobby: the boxes they bought,
the minis that came out of them, and where each mini stands on its way
from the sprue to the finished model. Every part of the hoard belongs to
exactly one user, and users see only their own hoard.

## Terms

| Term | Meaning |
|------|---------|
| **Mini** | One physical miniature, built or still on the sprue. The only thing with a hobby status. |
| **Box** | Something the user acquired that minis came out of: a kit, a starter set, a bundle, or sprues of one bought without their box. |
| **Edited box** | A box whose minis on the sprue the user counted themselves when adding it, instead of taking them as its kit describes. Sprues bought without their box are never edited boxes. |
| **Tag** | A user's own label for boxes, e.g. "Gift", "Second hand", "Shelf of shame". |
| **Progress** | How far the minis of a box have come: untouched, started or done. |
| **Kit** | A template for what a box can become: its variants and, per variant, its slots. Either a user's own kit or a [catalog](catalog.md) kit. |
| **Variant** | One either-or outcome of a kit, e.g. "Lootas" or "Burna Boyz". Most kits have one. A box records none; what each mini becomes is decided when it is built. |
| **Slot** | A number of minis in a variant and what they can be built as, e.g. "9 × Boy or Boss Nob". |
| **Name** | What a mini was built as, in the user's words ("Boss Nob", "Tankbusta Rokkiteer"). |
| **Part** | A term from the user's vocabulary for something physically on a mini ("Big Shoota", "Power Klaw"). |
| **Counts as** | Optional free text saying what a mini stands in for on the table. |
| **Faction** | An army a mini belongs to: a [catalog](catalog.md) faction ("Dark Angels") or one of the user's own factions. |
| **Own faction** | A faction the user created, e.g. a custom successor chapter; it can be part of another faction. |
| **Status** | Where a mini stands: on the sprue, built, primed, painted, done. |
| **Workbench** | The minis the user is currently working on. |
| **Departure** | A mini leaving the hoard while its record stays: sold, given away, stripped for parts, lost or broken. |
| **Gone** | A mini that departed. |

## Rules

### Minis

- A mini always has a name, even on the sprue; its factions are optional;
  it never needs its box to be listed, found or edited.
- The status follows the order sprue → built → primed → painted → done.
  Any status can be set, also backwards (a mistake, a stripped mini).
  Back to the sprue only for minis of a box, never for minis without a
  box: such a mini gets its sprue name back, keeps its parts, notes and
  factions, leaves the workbench and no longer uses up a suggestion.
- A mini on the sprue always belongs to a box. Sprues bought without
  their box are added as a box as well (see
  [Boxes and kits](#boxes-and-kits)).
- A mini may exist without a box (bought built, second hand, already
  painted, 3D printed, kitbashed); it starts built or further.
- A mini has at most one box as its origin; a mini without a box added
  from the catalog has the catalog kit as its origin instead, recorded
  like a box's kit. Further origins of a kitbash
  go into its notes; minis stripped for its parts are named as its
  sources of parts.
- Minis without a box are added in two ways:
  - **From the catalog:** a name that the slots of one catalog kit can be
    built as, with its faction, built or further. The mini records the
    kit, in the version it was found in, and the name it was found as as
    its sprue name; it suggests names and parts like a box's kit, from
    the slots that offer its sprue name, without counting what is left.
  - **Custom:** a mini the user put together (kitbash, conversion, 3D
    print, another manufacturer) with any name, factions, parts and notes.
    It starts built or further.

  Several alike minis are added at once; minis of the same kind in
  different states are added one after the other. Names, factions and
  parts can be changed later like on any mini; the kit stays. Minis
  added before kits were recorded have none.

### Boxes and kits

- Adding a box from a kit never asks what will be built. It creates its
  minis on the sprue:
  - for a kit with one variant, one per mini in its slots, named after the
    first suggestion of its slot, with the slot's faction or else the
    kit's first one;
  - for an either-or kit, as many as the kit yields (for a catalog kit, its
    `minis`), named after the kit ("Lootas / Burna Boyz"), with the kit's
    first faction; except the minis of a slot that all of its variants
    have alike (same count, suggestions, parts and factions), which are
    created as for a kit with one variant (the Spanner of Lootas and
    Burna Boyz);
  - for a bundle, also the minis of every kit in it, created as if that
    kit's box were added on its own. A bundle with two boxes of Lootas
    gets their minis twice.
- Before adding, the user can change how many minis each of these rows
  puts on the sprue, down to none as long as one mini is left, and the
  box's name; when several boxes are added at once, each gets the
  changed rows and name. A box whose rows then differ from its kit is an
  edited box.
- Sprues bought without their box are added the same way, as one box
  whose rows start at none; the user counts the minis they have. Such a
  box is recorded as sprues and never counts as an edited box, also when
  its rows change later. The kit is found by its name, a variant,
  its product code or barcode, or a name its slots can be built as; a
  bundle can be chosen as well, e.g. the Ork half of a starter set.
- A box's minis on the sprue can be changed later, row by row of its
  kit, also rows that have none: more puts further minis on the sprue as
  adding the box would, fewer deletes minis on the sprue of that row for
  good. Built and gone minis stay as they are. The box becomes an edited
  box.
- What a mini becomes is decided when it is built, mini by mini. It is
  offered what the slots it was put on the sprue from can be built as,
  together with their parts: the undecided minis of an either-or kit the
  names of every variant, so one box can yield two Lootas and three Burna
  Boyz; a Boy of a bundle only what the Boy slot offers, not the names
  and parts of the other kits in it. Kits only suggest; any name and
  part can still be given.
- A mini keeps the name it got on the sprue, or for a mini added from the
  catalog without a box the name it was found as, as its sprue name,
  which never changes. Custom minis have none. A suggestion is used up by the minis of the box built as it,
  and by those built under a name of the user's own that had it on the
  sprue.
- A box from a catalog kit records the kit's id and version.
- A box without a kit is created with a name and at least one mini,
  added by hand.
- A box is created with at least one mini, but it can become empty.
  Deleting minis never deletes their box: when a box has no minis left,
  gone ones included, the user is asked whether to delete it as well.
- Deleting a box asks whether its minis go too: either the box and all
  its minis, gone ones included, are deleted for good, or only the box
  and its minis on the sprue, gone ones included, and its other minis
  stay in the hoard without a box, keeping the box's kit as their kit.
- Kits only suggest. Any name and any part can be given to any mini, and a
  box may end up with more, fewer or other minis than its kit describes.
- Changing a kit never changes existing boxes or minis; neither does a
  new version of a catalog kit.
- A box records the day it was added (by default the day it is entered).
  It records no price.
- Boxes with the same name are numbered from 1, in the order they were
  added, to tell them apart. A box keeps its number when others are
  deleted; a new box gets the highest number of its name plus one, so the
  number of a deleted box can come again only when it was the highest.
  Lists sort boxes with the same name by their number.
- A box can carry any number of the user's tags. Each user has their own
  tags; renaming a tag renames it on every box.
- A box's progress is derived from its minis that are not gone, never
  stored: untouched while all of them are on the sprue, done once all of
  them are painted (painted or done), started in between. A box whose
  minis are all gone stays in the list of boxes and shows "All gone" in
  place of its progress; a box without any minis shows "Empty". The rule lives in the client's `hoard/models/`.
- A box's progress as a percentage counts each of its minis that are not
  gone by its status
  in equal steps: on the sprue 0, built 25, primed 50, painted 75, done
  100; the box gets the rounded average. The rule lives in the client's
  `hoard/models/` as well.

### Factions

- A mini's factions are catalog factions or the user's own factions. They
  can be changed at any time; a box only suggests them.
- Each user has their own factions, like the vocabulary of parts: a name,
  any number of aliases for search and input, and optionally the faction
  it is part of (a catalog faction or another own faction), e.g. a
  successor chapter that is part of the Dark Angels.
- Renaming an own faction renames it on every mini.
- A new own faction is given to minis by its name; it is created when the
  minis are saved, one per name ignoring case. An own faction no mini
  carries any more, gone ones included, is deleted.

### Parts

- Parts describe plastic, not rules. They are never checked against
  rules or kits.
- Each user has their own vocabulary of parts. A term has a name and
  any number of aliases (older names, other spellings) for search and
  input.
- Minis refer to terms, so renaming a term renames it on every mini.
- A term no mini carries any more, gone ones included, leaves the
  vocabulary.
- A part on a mini can be marked as swappable (magnetised).
- When choosing parts, the parts its kit suggests for the mini come first,
  then the rest of the vocabulary, then the parts of the catalog kits of
  its factions and the factions they are part of; a new term can be typed
  at any time. A part suggested by a catalog kit becomes a term of the
  user's vocabulary when it is first used.
- The user's own parts are the terms no catalog kit offers a part of the
  same name, ignoring case; the others count as parts of the catalog,
  also when the user typed them.

### Photos

- A mini past the sprue and a box can each have one photo of the real
  thing. A mini on the sprue has none; its box stands for it.
- The boxes of a kit in one hoard share their photo: it is chosen,
  replaced and removed for all of them at once, edited and renamed boxes
  and boxes added later included, and never differs between them.
  Sprues bought without their box and boxes without a kit have a photo
  of their own.
- A photo is a JPEG, PNG or WebP image, made at most 1600 px on its
  longer side and kept in its own aspect ratio and format.
- A new photo replaces the old one, which is deleted for good. A photo
  is deleted with its mini or box, the photo that the boxes of a kit
  share with the last of them, and all photos with the account; a
  mini that departs keeps its photo.
- Only the owner of the hoard sees and changes its photos. They are files
  beside the database, one folder per owner.
- A group of minis shows the photo of its mini whose photo was added
  last; minis without a photo show a placeholder, never their box's
  photo.

### Workbench

- A mini is on the workbench only because the user put it there. Built,
  primed or painted alone does not put it there.
- Minis are put on the workbench singly or several at once.
- A mini leaves the workbench when the user takes it off, when it
  reaches the last status (done), or when it departs.

### Leaving the hoard

- A mini leaves the hoard in one of two ways:
  - **Deleting** removes it for good, for an entry that was a mistake.
  - **A departure** keeps it as a gone mini with the reason (sold, given
    away, stripped for parts, lost or broken) and the day (by default the
    day it is entered).
- Any mini can depart, on the sprue or built. Its status, name, parts and
  factions stay as they were. A departure takes it off the workbench.
- Gone minis do not count in the lists of the hoard and the workbench, in
  starting a new model, or in a box's progress. A list shows them only
  when asked to.
- Gone minis still use up the suggestion of their kit.
- A gone mini can still be edited, and it can be brought back into the
  hoard, which removes its departure.
- A mini stripped for parts can name the minis that got its parts. Each of
  them shows it as a source of parts. Taking only some parts off a mini
  changes its parts and is no departure.
- Several minis depart together: alike minis on the sprue, as many as the
  user picks from their row on the box, or any minis the user selects in
  a list. Minis that are gone already do not depart again.

## Life of a mini

1. The user adds a box of a kit, or the sprues of one bought without
   their box. Its minis appear on the sprue, named after their slot.
2. While building, the user gives individual minis their names, parts
   and factions ("Boss Nob" with a power klaw; a Space Marine becomes a
   Crimson Wolf) and sets them to built, one by one or several at once.
3. The user puts some of them on the workbench.
4. Status changes move them through primed, painted and done; once done
   they leave the workbench.
5. Some leave the hoard later: sold, given away, stripped for parts that
   go into other minis, lost or broken.

## Lists of minis

Interfaces list minis, not boxes, wherever the hobby is concerned. Minis
past the sprue with the same name, factions and parts, glued or
swappable, form a group, whatever their box, status or workbench place: the group is shown with its count and its minis per status
("Boy · Slugga, Choppa · ×9"), and opened it lists each mini on its own.
The user changes single minis, one at a time or several selected
together, never a group as a whole; only leaving the hoard and deleting
also work for a whole group of a box; as soon as a mini's name, factions
or parts change, it belongs to another group. A table lists every mini on its own
line. The origin box is shown as a detail of each mini and can be used as
a filter, never as a level to navigate through.

Minis on the sprue of a box are not listed with the others: they are
taken from the sprue on their box. On a box, minis on the sprue that are
alike (same
name, factions, parts and notes) share a row with a count, from which the
user picks how many to build, to let depart or to delete. Minis past the
sprue and gone minis are acted on several at once by selecting them, one
by one, in a list; their parts can be changed together only while all of
them have the same name.

A separate list of boxes shows what was bought: per box its kit, factions,
progress, how many minis are still on the sprue and how many are painted,
when it was added and its tags. It is an overview of purchases. A box can
be opened to see what it was added from, how far its minis have come and
the minis themselves: those past the sprue grouped like every list of
minis, those on the sprue in their rows to be built. The lists of minis are still never browsed box by
box.

Filtering by faction depends on what the list is for:

- **Lists of the hoard and the workbench** show minis of that faction and
  of every faction that is part of it. "Dark Angels" shows Dark Angels
  and their successors, but no minis that are only Space Marines.
- **Starting a new model** for a faction offers every mini on the sprue
  that could become one: minis of that faction, of every faction it is
  part of, up the whole chain, and of its whole game system. Starting a
  Crimson Wolf (part of the Dark Angels) offers Crimson Wolves, Dark
  Angels, Space Marines and Warhammer 40,000 minis. The mini then gets
  the chosen faction in place of the one it had.

## Not part of this domain

- Rules data, datasheets, points and army lists. They may later refer to
  minis; the hoard never refers to them.
- The community kit catalog; it belongs to the [catalog](catalog.md)
  domain. Users' own kits stay in the hoard.
- Spare parts and leftover sprues.
- Painting recipes and paints.

## Open questions


- How tags are stored and managed (renaming, deleting); they have no data
  model yet.
- Whether minis can be grouped (a mob, a squad); left out for now.
- Whether `painted` should already take a mini off the workbench for users
  who do not base separately.
- What happens to the photo of a mini that is set back on the sprue.
- Whether statuses stay a fixed list or become configurable per user.
- What happens to minis when an own faction they use is deleted.
- The data model will change later for names of either-or kits: boxes,
  minis and sprue names store them joined with " / " ("Lootas / Burna
  Boyz"), which the screens show with "or" but search, and every other
  use of the stored text, sees with " / ". How they are stored instead is
  open.
- The data model will change soon for minis on the sprue: they will be
  handled apart from built minis instead of as minis with the status
  `sprue`. How they are stored and how building turns them into minis is
  open. The departure of minis on the sprue has to carry over. Minis on
  the sprue always belong to a box, which may make this simpler.
- What happens to the minis on the sprue without a box stored before
  every mini on the sprue had to belong to a box: whether they are moved
  into a box of their kit or set to built.
- Whether deleting minis on the sprue of a box also makes it an edited
  box, as lowering its rows does.
- Splitting a bundle by faction or kit in one step (the Ork half of a
  starter set), and sprues of several kits in one box (later; until then
  one box per kit).
