#!/bin/bash
#
# 检查 Hugo 字数统计脚本
# 需要安装 hugo 才能使用
#

set -e
strict=0
[[ ${1:-} != --strict ]] || strict=1
errors=0

echo "=========================================="
echo "Hugo 字数统计本地检查"
echo "=========================================="
echo ""

# 检查 hugo 是否安装
if ! command -v hugo &> /dev/null; then
    echo "❌ Hugo 未安装"
    echo ""
    echo "安装方法:"
    echo "  macOS:    brew install hugo"
    echo "  Ubuntu:   sudo apt install hugo"
    echo "  Windows:  winget install Hugo.Hugo.Extended"
    echo ""
    echo "或者访问: https://gohugo.io/installation/"
    exit 1
fi

echo "✅ Hugo 版本: $(hugo version)"
echo ""

# 确保子模块已初始化
if [ ! -d "themes/PaperMod/layouts" ]; then
    echo "🔄 初始化主题子模块..."
    git submodule update --init --recursive
fi

# 并行工作树各自构建，避免覆盖其他会话的检查结果。
echo "🔄 构建站点..."
check_dir=$(mktemp -d "${TMPDIR:-/tmp}/hugo-check.XXXXXXXX")
trap 'rm -rf -- "$check_dir"' EXIT
hugo --destination "$check_dir" --buildFuture --quiet

echo "✅ 构建完成"
echo ""

# 提取文章的字数统计
# 从生成的 HTML 中查找 meta 信息
echo "📊 文章字数统计结果:"
echo "=========================================="
echo ""

cd content/posts
for dir in */; do
    if [ -f "${dir}index.md" ]; then
        slug="${dir%/}"
        html_file="$check_dir/posts/${slug}/index.html"
        
        if [ -f "$html_file" ]; then
            # BSD grep (macOS) does not support -P; POSIX ERE is sufficient here.
            word_count=$(grep -oE '[0-9]+[[:space:]]*(字|words)' "$html_file" | head -1 || true)
            word_count=${word_count:-未找到}
            lang=$(sed -nE "s/^lang:[[:space:]]*['\"]?([[:alnum:]_-]+).*$/\\1/p" "${dir}index.md" | head -1)
            lang=${lang:-未设置}

            # 判断状态
            if [ "$lang" = "未设置" ]; then
                status="❌ 缺少 lang"
                errors=$((errors + 1))
            elif [[ $word_count == 未找到 ]]; then
                status="⚠️  未找到字数"
            elif [[ $lang == en && $word_count == *字 || $lang == zh && $word_count == *words ]]; then
                status="⚠️  lang=$lang 与字数单位不符"
                errors=$((errors + 1))
            else
                status="✅"
            fi
            
            printf "%-40s lang=%-4s count=%-12s %s\n" "$slug" "$lang" "$word_count" "$status"
        fi
    fi
done
cd ../..

if (( strict && errors )); then
    exit 1
fi

echo ""
echo "=========================================="
echo ""

# 启动预览服务器（可选）
REPLY=""
if [[ -t 0 ]]; then
    read -p "是否启动本地预览服务器? (y/N): " -n 1 -r
fi
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🚀 启动 Hugo 服务器..."
    echo "   访问 http://localhost:1313 查看效果"
    echo "   按 Ctrl+C 停止"
    echo ""
    hugo server -D
fi
