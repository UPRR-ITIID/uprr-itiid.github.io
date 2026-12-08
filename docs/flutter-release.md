# Flutter → APK + IPA automático (UPRR App Store)

**Todo es automático.** Haces `git push` a `main` y GitHub compila tu app, la renombra y publica una
release con el **`.apk`** y el **`.ipa` sin firmar**. No creas tags, no abres releases a mano, no firmas
nada. Configuras el workflow una vez en la vida y los siguientes pushes hacen lo mismo solos.

---

## 1. Sube tu proyecto Flutter a GitHub

```bash
git init
git add .
git commit -m "mi app flutter"
git remote add origin https://github.com/TU-USUARIO/REPO.git
git push -u origin main
```

Sube todo el proyecto: la carpeta `android/` **y** la carpeta `ios/`.

> **¿Te falta `ios/`?** Corre `flutter create . --org com.tudominio` dentro del proyecto (no pisa tu
> código, solo genera las plataformas) y vuelve a subir. Sin `ios/` no se puede construir el IPA.

## 2. Instala el workflow (una sola vez)

Descarga [`flutter-release.yml`](https://appstore.kizuna.home64.de/docs/flutter-release.yml) y guárdalo en tu repo como:

```
.github/workflows/release.yml
```

Crea las carpetas si no existen (`mkdir -p .github/workflows`). **No le cambies nada por dentro**: toma el
nombre de tu app del `pubspec.yaml` y la autorización del propio repositorio, así que nadie mete
contraseñas ni certificados.

> ¿No puedes abrir ese link? Pídele el archivo a tu instructor — es idéntico y se guarda igual en
> `.github/workflows/release.yml`.

## 3. Push a `main` → listo

```bash
git add . && git commit -m "build" && git push
```

En **Actions** ves el build: dos jobs en paralelo (Android en Linux, iOS en macOS — un `.ipa` solo se
compila en macOS/Xcode, por eso no depende de tu computadora). Cuando termine en verde entra a
**Releases**: ahí está tu `TuApp.apk` y `TuApp-unsigned.ipa`. Eso es todo.

Cada push reemplaza la release anterior (tag fijo `build`), así el link de descarga siempre apunta a tu
versión más reciente.

---

## Cómo se nombran los archivos

| Archivo | De dónde sale el nombre | Ejemplo |
|---|---|---|
| `.apk` | campo `name:` de tu `pubspec.yaml` | `pet_find.apk` |
| `.ipa` (sin firmar) | igual, con sufijo `-unsigned` | `pet_find-unsigned.ipa` |

Si el `pubspec.yaml` no tiene `name:`, se usa el nombre del repositorio. Que sea siempre el mismo nombre
es lo que permite que la tienda muestre **un solo botón de descarga** que siempre traiga lo último.

> **`.ipa` sin firmar:** se compila con `--no-codesign`, o sea sin certificado de Apple. Se instala con
> AltStore o Sideloadly (gratis). Para entregar en clase es suficiente y nadie necesita una cuenta de
> desarrollador de 99 USD/año.

---

## Para que tu app se vea bien en la UPRR App Store

Sube a la **raíz** de tu repo:

- `icon.png` — el icono de la app (la primera imagen también sirve como portada).
- `imagen1.png`, `imagen2.png` … hasta 8 capturas reales, numeradas.
- Un `README.md` en prosa contando qué hace tu app y cómo se usa. **Sin `<img>`** ni filas de badges: la
  tienda limpia el texto desde el README para armar la descripción corta y "Acerca de"; si solo hay
  imágenes o enlaces, la ficha queda vacía.

Cuando publiques tu listing en la tienda, pega el link de tu repo: la descripción se rellena sola desde tu
README y las imágenes se importan solas. No tienes que escribir metadata a mano.

---

## Si algo sale mal

| Síntoma | Arreglo |
|---|---|
| El job iOS falla con "no `ios/` directory" | `flutter create . --org com.tudominio` y sube la carpeta `ios/` |
| Falla en `pod install` | borra `ios/Podfile.lock`, corre `cd ios && pod install` local, sube el cambio |
| El workflow no arranca al hacer push | el archivo debe estar en `.github/workflows/release.yml` (no en la raíz), y el push debe ir a `main` o `master` |
| Solo aparece el `.apk`, con "iOS build pending" | abre Actions → job **ios** y pega el error; suele ser un plugin iOS sin soporte o falta de `ios/` |
| Tu build local y el del CI salen distintos | usa la misma versión de Flutter que el workflow (`3.24.0`) |

---

## Entregable mínimo por persona

1. Repo con `.github/workflows/release.yml`.
2. Un push a `main` en verde que genere una release con **`.apk` + `.ipa`**.
3. `icon.png` + hasta 8 capturas numeradas en la raíz del repo.
4. README en prosa (qué hace, cómo se usa) sin `<img>`.

Con eso ya puedes publicar tu listing: la metadata y las imágenes se completan solas desde el repo. Dudas →
pásale el link de tu repo al instructor y se revisa en la App Store.