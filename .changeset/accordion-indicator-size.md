---
'@cerberus/panda-preset': patch
---

Size the `Accordion.ItemGroup` default chevron with the `Accordion` `size`:
24px at `lg` and 16px at `sm`. The default indicator is the icon itself
(`asChild`), and the size rule only matched an icon inside the indicator, so
the chevron stayed at 16px at every size. The rule now matches both forms.
