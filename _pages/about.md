---
permalink: /
title: ""
excerpt: "Cheng Yan — Nanjing Medical University. Cancer biology, epigenetic regulation, and bioinformatics."
author_profile: true
redirect_from:
  - /about/
  - /about.html
---

# 👋 About Me {#about-me}

My name is **Cheng Yan**, and I am affiliated with **[Nanjing Medical University](https://english.njmu.edu.cn/)**. My research interests include **cancer biology, epigenetic regulation, and bioinformatics**.

I combine computational analyses with experimental approaches to investigate gene regulation and the molecular mechanisms underlying cancer development and progression.

🤝 I welcome opportunities to exchange ideas and collaborate with researchers across biomedical science and computational biology.

<p class="profile-links"><a href="https://scholar.google.com/citations?user=MpW5U2EAAAAJ&hl=en">Google Scholar ↗</a><a href="https://github.com/ychengDGC">GitHub ↗</a></p>

# 🔬 Research {#research}

- **Cancer biology:** gene regulation and molecular mechanisms in cancer development and progression.
- **Epigenetic regulation:** the relationship between epigenetic states and gene expression.
- **Bioinformatics:** computational analysis of biological data in combination with experimental research.

# 🔥 News {#news}

{% assign certificates = site.data.certificates | sort: "date" | reverse -%}
{% for cert in certificates -%}
- **{{ cert.date | date: "%B %-d, %Y" }}** — [{{ cert.issuer | escape }} {{ cert.credential | escape }}]({{ cert.image | relative_url }}) for *{{ cert.course | escape }}*.

{% endfor -%}

- **March 2026** — 🎉 Our review on endogenous retroviruses was published online in *BBA – Reviews on Cancer*. [Read the paper](https://doi.org/10.1016/j.bbcan.2026.189574).

- **September 2025** — 🎉 My abstract was accepted for written communication at the [19th National Congress on Laboratory Medicine of the Chinese Medical Association](https://cslm2025.sciconf.cn/en/web/index/29935), Jinan, China.
- **July 2024** — 🎉 My abstract was accepted for electronic poster presentation at the [18th National Congress on Laboratory Medicine of the Chinese Medical Association](https://cslm2024.sciconf.cn/en/web/index/21477), Hangzhou, China.

# 📝 Publications {#publications}

<p class="publication-note">† Equal contribution. See <a href="https://scholar.google.com/citations?user=MpW5U2EAAAAJ&hl=en">Google Scholar</a> for the latest citation information.</p>

<div class="paper-box">
<div class="paper-box-image"><a href="https://doi.org/10.1016/j.bbcan.2026.189574" aria-label="Read the endogenous retroviruses review"><img src="/images/erv-review.svg" alt="Endogenous retroviruses: development, immunity, disease, and therapeutic opportunities" width="600" height="400" loading="lazy"></a></div>
<div class="paper-box-text" markdown="1">

### [Endogenous retroviruses in development, immunity, and disease: From regulatory roles to therapeutic opportunities](https://doi.org/10.1016/j.bbcan.2026.189574)

**Cheng Yan†**, Wang Li†, Linjie Peng†, Juan Xu, Chenglin Zhou

*Biochimica et Biophysica Acta (BBA) – Reviews on Cancer*, **1881**(3), 189574, 2026.

This review examines how endogenous retroviruses regulate development and immunity, how their dysregulation contributes to disease, and how these elements may inform biomarkers and therapeutic strategies.

<p class="paper-links"><a href="https://doi.org/10.1016/j.bbcan.2026.189574">Paper ↗</a><a href="https://pubmed.ncbi.nlm.nih.gov/41833716/">PubMed ↗</a><a href="https://scholar.google.com/citations?view_op=view_citation&amp;user=MpW5U2EAAAAJ&amp;citation_for_view=MpW5U2EAAAAJ:u5HHmVD_uO8C">Scholar ↗</a><span class="show_paper_citations" data="MpW5U2EAAAAJ:u5HHmVD_uO8C"></span></p>

</div>
</div>

<p class="scholar-update" data-scholar-updated hidden></p>

# 📅 Conferences {#conferences}

- **October 30–November 1, 2025** — [19th National Congress on Laboratory Medicine of the Chinese Medical Association](https://cslm2025.sciconf.cn/en/web/index/29935), Jinan, China. **Abstract accepted for written communication.**
- **August 22–24, 2024** — [18th National Congress on Laboratory Medicine of the Chinese Medical Association](https://cslm2024.sciconf.cn/en/web/index/21477), Hangzhou, China. **Abstract accepted for electronic poster presentation.**

# 📜 Certificates {#certificates}

{% for cert in certificates %}
<div class="certificate-entry{% if forloop.first %} certificate-latest{% endif %}">
  <div>
    <strong>{{ cert.course | escape }}</strong>
    <p class="paper-links">
      <span>{{ cert.issuer | escape }} · <time datetime="{{ cert.date }}">{{ cert.date | date: "%B %-d, %Y" }}</time></span>
      <a href="{{ cert.image | relative_url }}" aria-label="View {{ cert.issuer | escape }} certificate for {{ cert.course | escape }}">View {{ cert.credential | replace: "Certificate", "certificate" | escape }}</a>
    </p>
  </div>
  {% if forloop.first %}
  <a class="certificate-thumbnail" href="{{ cert.image | relative_url }}">
    <img src="{{ cert.thumbnail | default: cert.image | relative_url }}" alt="Enlarge the latest certificate from {{ cert.issuer | escape }} for {{ cert.course | escape }}" width="660" height="510" loading="lazy" decoding="async">
  </a>
  {% endif %}
</div>
{% endfor %}

# 💬 Contact {#contact}

Find my publications on [Google Scholar](https://scholar.google.com/citations?user=MpW5U2EAAAAJ&hl=en), or visit my [GitHub profile](https://github.com/ychengDGC).

<p class="site-footer">Cheng Yan · Academic homepage</p>
