---
trigger: always_on
description: Mandatory live-operating status verification for all ExitBite restaurant additions and edits
---

# Mandatory Store Operating-Status Verification

Whenever adding new stations, adding new restaurants, or editing `data/stores*.json` in this repository:

1. **Verify every single store is currently open (2025–2026)** via web search before writing it into `data/stores*.json`.
2. **Check for permanent closures, relocations, and rebrands/concepts changes** at the specific branch level (e.g., a mall restaurant rebranding to a different concept, or a flagship branch closing while another city's branch stays open).
3. **Never rely on memory alone** for independent cafes, bistros, izakayas, or older blog-famous spots. If no recent (2025–2026) confirmation exists, replace it with a verified, actively operating local restaurant.
4. **Verify late-night hours** for all 宵夜 (open past 23:00) entries so closed shops never appear lit at midnight.
5. **Enforce in Swarm briefs**: Every `@core` curation brief must include this check, and `@verifier` must spot-check newly added independent stores before sign-off.
