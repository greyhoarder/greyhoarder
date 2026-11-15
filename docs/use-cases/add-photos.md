# Use case: Add photos to minis and boxes

- **ID:** PHOTOS
- **Status:** Approved
- **Screens:** [Mini](../screens/mini.md), [Box](../screens/box.md),
  [Hoard](../screens/hoard.md)
- **Domain rules:** [hoard: Minis](../domains/hoard.md#minis),
  [hoard: Boxes and kits](../domains/hoard.md#boxes-and-kits),
  [ADR-0010](../adr/0010-authorization-and-data-ownership.md)
- **Related:** [Edit your profile](edit-your-profile.md) (the same way of
  choosing and storing a picture)

## Goal

The user gives a mini or a box a photo of the real thing, so they
recognise it at a glance on its page and in the lists of the hoard. The
boxes of a kit share one photo, so the user adds it once.

## Not in scope

- More than one photo per mini or box, e.g. a gallery of the progress.
- Showing the box's photo on its minis: a mini without a photo of its own
  shows the placeholder.
- Cropping, rotating or editing a photo beyond making it smaller.
- Images that come with catalog kits: the photo of a kit's boxes is the
  user's own and shows in their hoard only.
- A photo of its own for one box among the boxes of a kit.
- One photo for several minis.
- Loading a photo from a web address; an image from the web is copied
  and pasted instead.

## Requirements

### Requirement: A photo for a mini

The system SHALL let the user choose a photo for a mini past the sprue
from its page, or take one with the camera where the device has one, and
SHALL show it in place of the placeholder. Minis on the sprue have no
photo; their box stands for them.

#### Scenario: Adding a photo (PHOTOS-01)

- **Given** a built Boy without a photo
- **When** the user chooses a photo on its page
- **Then** the page shows the photo in place of the placeholder

#### Scenario: A mini on the sprue (PHOTOS-13)

- **Given** a Boy on the sprue of its box
- **When** the user opens it
- **Then** no photo is offered

### Requirement: Where a photo comes from

The system SHALL offer three ways to get a photo, for a mini and for a
box alike: a file from the device, a photo taken with the camera where
the device has one, and an image pasted from the clipboard, e.g. one
copied from a web page.

#### Scenario: Pasting an image (PHOTOS-14)

- **Given** a built Boy without a photo, and an image copied from a web
  page
- **When** the user pastes it as its photo
- **Then** the page shows that image as the photo

#### Scenario: Nothing to paste (PHOTOS-15)

- **Given** the clipboard holds no image
- **When** the user pastes it as a photo
- **Then** the user is told that there is no image to paste, and the
  photo stays as it was

### Requirement: A photo for a box

The system SHALL let the user choose a photo for a box from its page in
the same way.

#### Scenario: Adding a photo to a box (PHOTOS-02)

- **Given** a box of Boyz without a photo
- **When** the user chooses a photo on its page
- **Then** the page shows the photo in place of the placeholder

### Requirement: The boxes of a kit share their photo

The system SHALL keep one photo for all boxes of a kit in the user's
hoard: a photo chosen on the page of one of them shows on every box of
that kit, edited and renamed boxes and boxes added later as well, and
SHALL say so where the photo is chosen and removed. Sprues bought
without their box and boxes without a kit do not take part; each of
them has a photo of its own.

#### Scenario: One photo for all boxes of a kit (PHOTOS-16)

- **Given** three boxes of Boyz without a photo
- **When** the user chooses a photo on the page of one of them
- **Then** all three show that photo

#### Scenario: A box added later (PHOTOS-17)

- **Given** a box of Boyz with a photo
- **When** the user adds another box of Boyz
- **Then** the new box shows that photo

#### Scenario: Sprues bought without their box (PHOTOS-18)

- **Given** a box of Boyz with a photo, and sprues of Boyz bought
  without their box
- **When** the user opens the sprues
- **Then** they show the placeholder, and a photo chosen for them shows
  on them only

#### Scenario: Replacing the photo of a kit's boxes (PHOTOS-19)

- **Given** two boxes of Boyz with a photo
- **When** the user chooses another photo on the page of one of them
- **Then** both show the new photo, and the old one is deleted

#### Scenario: Removing the photo of a kit's boxes (PHOTOS-21)

- **Given** two boxes of Boyz with a photo
- **When** the user removes the photo on the page of one of them
- **Then** both show the placeholder again, and the photo is deleted

### Requirement: Change and remove

The system SHALL let the user replace a photo with another one and remove
it; a removed or replaced photo is deleted for good.

#### Scenario: Replacing a photo (PHOTOS-03)

- **Given** a mini with a photo
- **When** the user chooses another photo
- **Then** the new one is shown, and the old one is deleted

#### Scenario: Removing a photo (PHOTOS-04)

- **Given** a box with a photo
- **When** the user removes it
- **Then** the placeholder is shown again, and the photo is deleted

### Requirement: Photos in the lists

The system SHALL show the photo wherever the mini or box is shown with a
placeholder today: the cards and rows of the hoard, the minis of a box,
and the box on a mini's page. A group of minis SHALL show the photo of
the mini of the group whose photo was added last, and the placeholder
while none of them has one.

#### Scenario: A mini in the hoard (PHOTOS-05)

- **Given** a built Boy with a photo
- **When** the user opens the minis of the hoard
- **Then** the group of Boyz shows that photo

#### Scenario: A box in the hoard (PHOTOS-06)

- **Given** a box with a photo
- **When** the user opens the boxes of the hoard
- **Then** its card shows the photo

### Requirement: Only images of a limited size

The system SHALL make a chosen photo smaller in the browser before it is
sent, keeping its aspect ratio and its format, MUST accept only JPEG, PNG
and WebP images of a limited size, and SHALL tell the user when a file is
none of them.

#### Scenario: Not an image (PHOTOS-07)

- **Given** a file that is no JPEG, PNG or WebP image
- **When** the user chooses it
- **Then** the user is told to choose an image, and the photo stays as it
  was

#### Scenario: Refused by the server (PHOTOS-08)

- **Given** a request with a file over the limit or of another type
- **When** it reaches the server
- **Then** it is refused and nothing is stored

### Requirement: Only the owner sees a photo

The system MUST serve and change the photo of a mini or box only for the
user whose hoard it is in.

#### Scenario: Another user asks (PHOTOS-09)

- **Given** mira's mini with a photo
- **When** a request for that photo reaches the server with ben's session
- **Then** it is refused as if the photo did not exist

#### Scenario: Another user's boxes of the same kit (PHOTOS-23)

- **Given** mira's box of Boyz with a photo, and a box of Boyz in
  ben's hoard
- **When** ben opens his box
- **Then** it shows the placeholder

### Requirement: Photos go with their mini or box

The system SHALL delete the photo of a mini or box when the mini or box
is deleted, and all photos of an account when the account is deleted. A
mini that leaves the hoard keeps its photo. The photo that the boxes of a
kit share SHALL be deleted when the last box of that kit is deleted.

#### Scenario: Deleting a box (PHOTOS-10)

- **Given** a box with a photo whose minis have photos too
- **When** the user deletes the box with its minis
- **Then** the photos of the box and of its minis are deleted

#### Scenario: Deleting the last box of a kit (PHOTOS-22)

- **Given** two boxes of Boyz with a photo
- **When** the user deletes one of them, and then the other
- **Then** the remaining box keeps the photo after the first, and the
  photo is deleted with the second

#### Scenario: A mini leaves the hoard (PHOTOS-11)

- **Given** a mini with a photo
- **When** the user marks it as sold
- **Then** it keeps its photo

### Requirement: Nothing changes on failure

The system MUST leave the photo as it was when saving fails, and SHALL
tell the user.

#### Scenario: The server does not save (PHOTOS-12)

- **Given** the server can't save
- **When** the user chooses a photo for a mini
- **Then** the user is told that the photo can't be saved right now, and
  the mini shows what it showed before

## Open questions


- What happens to the photo of a mini that is set back on the sprue.
- Backups: photos are files beside the database, like the profile
  pictures; how they are saved and restored with an instance.
