# Flutter → Release con APK + IPA (flujo para todo el equipo)

Objetivo: cualquier integrante del equipo de Flutter, desde su propia máquina o desde GitHub,
obtiene **`app-release.apk`** e **`.ipa`** sin configurar firmas a mano. La ruta recomendada es
**GitHub Actions**: subes el repo, empujas un tag y los dos builds salen solos en Releases.

---

## Opción A (recomendada): GitHub Actions — APK + IPA automáticos

### 1. Sube tu proyecto a GitHub
```bash
git init
git add .
git commit -m "mi app flutter"
git remote add origin https://github.com/TU-USUARIO/REPO.git
git push -u origin main
```
> El repo debe incluir la carpeta `ios/`. Si solo ves `android/`, corre `flutter create . --org com.tudominio` para generar las plataformas faltantes (no pisa tu código, sólo crea `ios/`, `macos/`, etc.).

### 2. Agrega el workflow de release

Descarga [`flutter-release.yml`](https://appstore.kizuna.home64.de/docs/flutter-release.yml) (link directo,
se abre/descarga solo), y guárdalo en tu repo como **`.github/workflows/release.yml`**.
Crea la carpeta si no existe. No hay que cambiar nada dentro del archivo: usa el nombre de tu repo
y tu token automáticamente.

**Qué hace:** compila el APK en Linux y el IPA en macOS (el `.ipa` *exige* macOS + Xcode — por eso no
se puede hacer desde Windows ni Linux), renombra ambos con el nombre de tu repo, y los adjunta a un
GitHub Release. Al terminar tienes `TuApp.apk` y `TuApp.ipa` descargables en **Releases**.

> ¿No puedes abrir ese link? Pídele a tu instructor el archivo `flutter-release.yml` — es el mismo
> contenido, se guarda igual en `.github/workflows/release.yml`.

### 3. Publica el release
```bash
git add .github/workflows/release.yml
git commit -m "ci: release apk+ipa"
git push
git tag v1.0.0
git push origin v1.0.0
```
En ~15–20 min entra a **GitHub → tu repo → Releases** y descarga el `.apk` y el `.ipa`.
Ese es el link que pegas en la entrega del store (y el que el prefill del UPRR App Store usa para
detectar plataformas).

### 4. Cómo se ve bien en la tienda
- Sube **8 imágenes numeradas** a la raíz del repo: `imagen1.png` … `imagen8.png` (capturas reales de la app).
- Un icono en la raíz llamado `icon.png`.
- El `README.md` con prosa real (qué hace, por qué, cómo se usa): el store lo convierte automáticamente
  en descripción corta + "Acerca de". Evita solo badges/links.

---

## Opción B: builds locales (si prefieres tu propia máquina)

**Android (funciona en Linux / Windows / macOS):**
```bash
flutter pub get
flutter build apk --release
# salida: build/app/outputs/flutter-apk/app-release.apk
```
APK sin firma de release se instala igual; si piden firmado, genera un keystore:
```bash
keytool -genkey -v -keystore upload-keystore.jks -keyalg RSA -alias upload \
  -validity 10000 -keysize 2048        # te pedirá storepass/keypass; NO los subas al repo
flutter build apk --release --obfuscate --split-debug-info=debug-info
```

**iOS / iPadOS (requiere macOS + Xcode — no se puede en Windows/Linux):**
```bash
cd ios && pod install --repo-update && cd ..
flutter build ipa --release          # necesita firma (certificados Apple Developer) o --no-codesign
# salida: build/ios/ipa/<TuApp>.ipa  (si sale .xcarchive, usa: xcodebuild -exportArchive …)
```
Sin cuenta de desarrollador paga: `flutter build ipa --release --no-codesign` y luego instala con
AltStore / Sideloadly, o súbelo a la tienda como entrega académica.

---

## Reglas rápidas (para no perder tiempo)
| Síntoma | Causa / arreglo |
|---|---|
| "No ios/ folder" | `flutter create . --org com.tudominio` para regenerar plataformas |
| Pods fallan en CI | agrega `run: cd ios && pod install --repo-update` antes del build (ya está en el workflow) |
| El tag no dispara el workflow | el tag debe empezar con `v` (`v1.0.0`) y haberse pusheado: `git push origin v1.0.0` |
| `.ipa` vacío / firma inválida | usa `--no-codesign` para entregas académicas, o configura certificados en Apple Developer |
| La app se ve distinta en cada plataforma | misma versión de Flutter local y CI (`flutter --version`); fija la versión en el workflow |

**Entregable mínimo por equipo:** un `.apk` + un `.ipa` en Releases (o adjuntos), 8 capturas numeradas,
`icon.png`, y README con prosa. Con eso la app pasa revisión del instructor y se publica en el store.