# Phisies Cloud Virtualization Blog

Hugo-Projekt für https://www.phisiescloud.com. Das Design liegt vollständig in diesem Projekt, es gibt kein externes Theme.

## Lokal ansehen

Hugo installieren (Windows: `winget install Hugo.Hugo.Extended`, macOS: `brew install hugo`), dann im Projektordner:

    hugo server -D

Die Vorschau läuft unter http://localhost:1313. `-D` zeigt auch Entwürfe.

## Neuer Beitrag

    hugo new content posts/2027/2027-01-mein-thema

1. `index.md` im neuen Ordner schreiben, Bilder in denselben Ordner legen: `![Was zu sehen ist](bild.png "Optionale Bildunterschrift")`
2. `url`, `title` und `tags` im Kopf prüfen. Die `url` nach dem Veröffentlichen nicht mehr ändern.
3. `draft: true` entfernen, committen und nach `main` pushen. GitHub veröffentlicht automatisch.

Deutsche Beiträge bekommen im Kopf zusätzlich:

    params:
      lang: de

## Erstmals veröffentlichen

1. Auf GitHub ein leeres, öffentliches Repository anlegen, z. B. `phisiescloud-blog`.
2. Im Repository unter **Settings > Pages** als Source **GitHub Actions** wählen.
3. Im Projektordner:

       git init -b main
       git add .
       git commit -m "Blog von Blogger zu Hugo umgezogen"
       git remote add origin https://github.com/BENUTZER/phisiescloud-blog.git
       git push -u origin main

4. Nach dem Lauf unter **Actions** die Vorschau auf `https://BENUTZER.github.io/phisiescloud-blog/` prüfen. Der alte Blog bleibt dabei unverändert online.

## Domain umstellen

Die Reihenfolge ist wichtig, damit niemand anderes die Domain bei GitHub belegen kann.

1. In den GitHub-Kontoeinstellungen unter **Pages** die Domain `phisiescloud.com` verifizieren (TXT-Eintrag).
2. Im Repository unter **Settings > Pages** als Custom domain `www.phisiescloud.com` eintragen.
3. Den Workflow unter **Actions** einmal neu starten, damit alle Adressen auf die Domain zeigen.
4. Beim DNS-Anbieter die alten Blogger-Einträge (`ghs.google.com`, Google-IPs) ersetzen. Einträge für E-Mail (MX, TXT) nicht anfassen.

   | Name | Typ | Ziel |
   | --- | --- | --- |
   | www | CNAME | BENUTZER.github.io |
   | @ | A | 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 |

5. Sobald GitHub das Zertifikat ausgestellt hat (bis zu 24 Stunden), **Enforce HTTPS** aktivieren.
6. In der Google Search Console `https://www.phisiescloud.com/sitemap.xml` neu einreichen.

Zurück zu Blogger geht es jederzeit über die alten DNS-Einträge. Vorher notieren und den Blogger-Blog nicht löschen.

## Optional

- **Impressum:** `content/impressum.md` ausfüllen und `draft: false` setzen. Der Link im Footer erscheint dann von selbst.
- **Datenschutzerklärung:** als `content/privacy.md` anlegen, der Footer verlinkt sie automatisch.
- **Kommentare:** auf https://giscus.app einrichten und die vier Werte in `hugo.toml` eintragen.
