# Canonical Orthographic and Silhouette Specification

Create eight canonical full-body renders:

## Male

- front orthographic
- back orthographic
- left orthographic
- right orthographic

## Female

- front orthographic
- back orthographic
- left orthographic
- right orthographic

## Camera rules

- true orthographic projection
- identical scale across front/back/left/right
- identical ground plane
- identical body pose
- identical head height
- no perspective distortion
- no lens effects
- no depth of field
- no labels overlapping the body
- neutral flat lighting for silhouette checking

## Silhouette masks

For each canonical view, also export a binary silhouette:

- body = solid white
- background = solid black
- no internal edges
- no shadows
- no antialiasing if used for pixel comparison

## Compare

Measure and record:

- total height
- shoulder width
- chest width
- waist width
- pelvis width
- upper-arm width
- forearm width
- thigh width
- calf width
- head width
- hand length
- foot length
- crotch height
- knee height
- ankle height

The silhouette must be approved before topology detail is treated as final.
