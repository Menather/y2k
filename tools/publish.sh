#!/bin/sh
# Met la démo en ligne sur github.io : sh tools/publish.sh [--essai]
# Construit tout, puis remplace le contenu de la branche gh-pages. --essai s'arrête avant l'envoi.
set -e
cd "$(dirname "$0")/.."
if [ -n "$(git status --porcelain)" ]; then
	echo "Des changements ne sont pas commités : rien n'est publié." >&2
	exit 1
fi
npm run build
# Les tests et les captures ne dépendent pas l'un de l'autre : ensemble, ils prennent moitié moins de temps.
npm run check &
check=$!
npm run shots || { kill "$check"; exit 1; }
wait "$check"
touch build/web/.nojekyll
version=$(node -p "require('./package.json').version")
# Un index à part : ni la branche ni les fichiers en cours ne bougent.
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
store=$(git rev-parse --absolute-git-dir)
tree=$(cd build/web && export GIT_INDEX_FILE="$work/index" && git --git-dir="$store" --work-tree=. add -A -f . && git --git-dir="$store" write-tree)
before=$(git ls-remote origin refs/heads/gh-pages | cut -f1)
parent=""
if [ -n "$before" ]; then
	git fetch -q --depth 1 origin gh-pages
	parent="-p $before"
fi
new=$(git commit-tree "$tree" $parent -m "Version $version, depuis $(git rev-parse --short HEAD)")
git ls-tree -r --name-only "$new"
[ "$1" = "--essai" ] && exit 0
git push origin "$new:refs/heads/gh-pages"
echo "Version $version envoyée. GitHub met une minute ou deux à l'afficher."
