# fix/register-gradient

The header Register button (.nav-cta) gradient now ends at #1E8FE0 instead of --accent-blue #2B6FD4. Navy #0D1B40 text measures 6.92:1 at the cyan start and about 4.9:1 at the new end, where it was 4.10:1 before, so the whole button passes 4.5:1. The other uses of --accent-blue are unchanged.
