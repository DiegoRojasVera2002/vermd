#!/usr/bin/env bash
# Instalar vermd como comando del usuario. No requiere sudo.
set -euo pipefail

asegurar_path_shell() {
    local startup="$1" directory="$2" line backup
    printf -v line 'export PATH=%q:"$PATH"' "$directory"
    if [[ -f "$startup" ]]; then
        if command -v rg >/dev/null 2>&1; then
            if rg -Fqx -- "$line" "$startup"; then return 0; fi
        elif grep -Fqx -- "$line" "$startup"; then
            return 0
        fi
        backup="$startup.backup.vermd.$(date +%Y%m%d-%H%M%S).$$"
        cp -p -- "$startup" "$backup"
        printf 'Copia de la configuración anterior: %s\n' "$backup"
    fi
    printf '\n# vermd: acceso al visor de Markdown\n%s\n' "$line" >> "$startup"
    printf 'PATH preparado para nuevas terminales en %s\n' "$startup"
}

main() {
    repo_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
    install_dir="$HOME/.local/bin"
    custom_destination=false
    if [[ "${1:-}" == '--help' || "${1:-}" == '-h' ]]; then
        printf 'Uso: bash scripts/instalar_vermd.sh [--destino CARPETA]\n'
        exit 0
    fi
    if [[ "${1:-}" == '--destino' && $# == 2 ]]; then
        install_dir="$2"
        custom_destination=true
    elif (( $# )); then
        printf 'Uso: bash scripts/instalar_vermd.sh [--destino CARPETA]\n' >&2
        exit 2
    fi

    if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
        printf 'Instala Node.js y npm antes de instalar vermd.\n' >&2
        exit 1
    fi

    mkdir -p -- "$install_dir"
    install_dir="$(cd -- "$install_dir" && pwd)"
    runtime_dir="$install_dir/.vermd"
    mkdir -p -- "$runtime_dir"
    dependencies_ready=false
    if cmp -s -- "$repo_dir/scripts/vermd-package.json" "$runtime_dir/package.json" && \
        node -e 'const p=require(process.argv[1]); for (const [name,version] of Object.entries(p.dependencies)) { const m=require(process.argv[2]+"/node_modules/"+name+"/package.json"); if(m.version!==version)process.exit(1); }' \
        "$runtime_dir/package.json" "$runtime_dir" 2>/dev/null; then
        dependencies_ready=true
    fi
    if [[ "$dependencies_ready" == false ]]; then
        install -m 0644 -- "$repo_dir/scripts/vermd-package.json" "$runtime_dir/package.json"
        printf 'Preparando dependencias locales (solo durante la instalación)…\n'
        npm install --prefix "$runtime_dir" --ignore-scripts --no-audit --no-fund --prefer-offline
    fi
    install -m 0644 -- "$repo_dir/scripts/vermd_viewer.cjs" "$runtime_dir/viewer.cjs"
    destination="$install_dir/vermd"
    if [[ -e "$destination" || -L "$destination" ]]; then
        if ! cmp -s -- "$repo_dir/vermd" "$destination"; then
            backup="$destination.backup.$(date +%Y%m%d-%H%M%S).$$"
            cp -p -- "$destination" "$backup"
            printf 'Copia del comando anterior: %s\n' "$backup"
        fi
    fi
    if ! cmp -s -- "$repo_dir/vermd" "$destination"; then
        install -m 0755 -- "$repo_dir/vermd" "$destination"
    else
        chmod u+x -- "$destination"
    fi
    printf 'Comando instalado en %s\n' "$destination"
    case ":$PATH:" in
        *":$install_dir:"*) printf 'Ya puedes escribir vermd desde cualquier carpeta.\n' ;;
        *)
            if [[ "$custom_destination" == false ]]; then
                user_shell="${SHELL:-}"
                case "${user_shell##*/}" in
                    zsh) asegurar_path_shell "$HOME/.zshrc" "$install_dir" ;;
                    bash) asegurar_path_shell "$HOME/.bashrc" "$install_dir" ;;
                esac
            fi
            printf '\nPara activarlo en tu terminal actual, ejecuta:\n'
            printf 'export PATH=%q:"$PATH"\n' "$install_dir"
            ;;
    esac
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then main "$@"; fi
