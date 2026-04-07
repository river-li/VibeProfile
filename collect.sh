#!/usr/bin/env bash
# Vibe Profile — Data Collector
# Scans ~/.claude, ~/.codex, ~/.gemini and produces profile-data.json
# No conversation content is extracted — only aggregate statistics.

set -euo pipefail

OUTPUT="profile-data.json"
CUSTOM_DIRS=()

while [[ $# -gt 0 ]]; do
  case $1 in
    --dir=*)
      CUSTOM_DIRS+=("${1#*=}")
      shift
      ;;
    --dir)
      CUSTOM_DIRS+=("$2")
      shift 2
      ;;
    *)
      OUTPUT="$1"
      shift
      ;;
  esac
done

if [ ${#CUSTOM_DIRS[@]} -gt 0 ]; then
  echo "🔍 Analyzing custom directories..."
  for d in "${CUSTOM_DIRS[@]}"; do
    if [[ -f "$d/stats-cache.json" ]]; then
      export CLAUDE_DIR="$d"
      echo "   💡 Auto-detected Claude data in $d"
    elif [[ -d "$d/sessions" ]] || [[ -n "$(find "$d" -maxdepth 3 -name '*.jsonl' 2>/dev/null | head -n 1)" ]]; then
      export CODEX_DIR="$d"
      echo "   💡 Auto-detected Codex data in $d"
    elif [[ -d "$d/tmp" ]] || [[ -n "$(find "$d" -maxdepth 4 -name 'session-*.json' 2>/dev/null | head -n 1)" ]]; then
      export GEMINI_DIR="$d"
      echo "   💡 Auto-detected Gemini data in $d"
    else
      echo "   ⚠️ Could not auto-detect format in $d. Ignoring."
    fi
  done
  echo ""
fi

TMPDIR_VP=$(mktemp -d)
trap 'rm -rf "$TMPDIR_VP"' EXIT

CLAUDE_DIR="${CLAUDE_DIR:-$HOME/.claude}"
CODEX_DIR="${CODEX_DIR:-$HOME/.codex}"
GEMINI_DIR="${GEMINI_DIR:-$HOME/.gemini}"

export CLAUDE_DIR CODEX_DIR GEMINI_DIR

echo "🔍 Vibe Profile Collector"
echo "========================="

###############################################################################
# 1. Claude Code — $CLAUDE_DIR/stats-cache.json
###############################################################################
CLAUDE_FILE="$TMPDIR_VP/claude.json"

echo "📦 Collecting Claude Code data..."
python3 -c "
import json, os, glob, sys
from datetime import datetime
from collections import defaultdict

claude_dir = os.environ.get('CLAUDE_DIR')
out_path = os.environ.get('CLAUDE_FILE')

# Output accumulators
daily = []
model_usage = {}
total_sessions = 0
total_messages = 0

print('  🔍 Claude: Deep scanning project histories for highest accuracy...', file=sys.stderr)
projects_dir = os.path.join(claude_dir, 'projects')
daily_activity = defaultdict(int)
m_usage = defaultdict(lambda: {'in':0, 'out':0, 'cc':0, 'cr':0, 'calls':0})

if os.path.isdir(projects_dir):
    jsonl_files = glob.glob(os.path.join(projects_dir, '*', '*.jsonl'))
    total_sessions = len(jsonl_files)
    for jfile in jsonl_files:
        try:
            with open(jfile, 'r', errors='ignore') as f:
                for line in f:
                    if not line.strip(): continue
                    try:
                        record = json.loads(line)
                        if record.get('type') == 'assistant' and 'message' in record:
                            total_messages += 1
                            ts = record.get('timestamp')
                            if ts:
                                if isinstance(ts, str):
                                    ts = ts.replace('Z', '+00:00')
                                    dt = datetime.fromisoformat(ts[:10]).strftime('%Y-%m-%d')
                                else:
                                    if ts > 1e11: ts /= 1000
                                    dt = datetime.fromtimestamp(ts).strftime('%Y-%m-%d')
                                daily_activity[dt] += 1
                            
                            msg = record['message']
                            model = msg.get('model', 'unknown')
                            usage = msg.get('usage', {})
                            m = m_usage[model]
                            m['calls'] += 1
                            m['in'] += usage.get('input_tokens', 0)
                            m['out'] += usage.get('output_tokens', 0)
                            m['cc'] += usage.get('cache_creation_input_tokens', 0)
                            m['cr'] += usage.get('cache_read_input_tokens', 0)
                    except:
                        pass
        except:
            pass

for d, c in daily_activity.items():
    daily.append({'date': d, 'messageCount': c, 'sessionCount': 1, 'toolCallCount': 0})

for model, usage in m_usage.items():
    model_usage[model] = {
        'inputTokens': usage['in'],
        'outputTokens': usage['out'],
        'cacheCreationInputTokens': usage['cc'],
        'cacheReadInputTokens': usage['cr'],
    }
print(f'  ✅ Claude: Analyzed {total_sessions} projects and {total_messages} messages', file=sys.stderr)

result = {
    'provider': 'claude',
    'totalSessions': total_sessions,
    'totalMessages': total_messages,
    'dailyActivity': daily,
    'modelUsage': model_usage,
}

json.dump(result, sys.stdout, indent=2)
" > "$CLAUDE_FILE"

###############################################################################
# 2. Codex CLI — $CODEX_DIR/sessions/**/*.jsonl
###############################################################################
CODEX_FILE="$TMPDIR_VP/codex.json"

if [[ -d "$CODEX_DIR/sessions" ]]; then
  echo "📦 Collecting Codex CLI data..."
  python3 -c "
import json, os, glob, sys
from datetime import datetime
from collections import defaultdict

sessions_dir = os.path.join(os.environ.get('CODEX_DIR'), 'sessions')
session_files = sorted(glob.glob(os.path.join(sessions_dir, '**/*.jsonl'), recursive=True))

total_sessions = 0
daily_activity = defaultdict(lambda: {'messageCount': 0, 'sessionCount': 0, 'tokensByModel': {}})
model_usage = defaultdict(lambda: {
    'inputTokens': 0, 'outputTokens': 0,
    'cachedInputTokens': 0, 'reasoningTokens': 0
})
hour_counts = defaultdict(int)
first_date = None
sessions_meta = []

for sf in session_files:
    try:
        session_date = None
        session_model = None
        max_total_tokens = None
        session_start = None

        with open(sf) as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    entry = json.loads(line)
                except json.JSONDecodeError:
                    continue

                ts = entry.get('timestamp', '')
                etype = entry.get('type', '')

                # Extract session metadata
                if etype == 'session_meta':
                    payload = entry.get('payload', {})
                    session_start = payload.get('timestamp', ts)
                    if session_start:
                        try:
                            dt = datetime.fromisoformat(session_start.replace('Z', '+00:00'))
                            session_date = dt.strftime('%Y-%m-%d')
                            hour_counts[str(dt.hour)] += 1
                            if first_date is None or session_date < first_date:
                                first_date = session_date
                        except:
                            pass
                    total_sessions += 1

                # Extract model from turn_context
                elif etype == 'turn_context':
                    payload = entry.get('payload', {})
                    m = payload.get('model', '')
                    if m:
                        session_model = m

                # Count messages
                elif etype == 'event_msg':
                    payload = entry.get('payload', {})
                    if payload.get('type') == 'user_message':
                        if session_date:
                            daily_activity[session_date]['messageCount'] += 1

                    # Extract token usage
                    if payload.get('type') == 'token_count':
                        info = payload.get('info', {})
                        total_usage = info.get('total_token_usage', {})
                        if total_usage:
                            max_total_tokens = total_usage

                elif etype == 'response_item':
                    payload = entry.get('payload', {})
                    if payload.get('role') == 'user':
                        if session_date:
                            daily_activity[session_date]['messageCount'] += 1

        # After processing file, record session
        if session_date:
            daily_activity[session_date]['sessionCount'] += 1

        # Record final token counts for this session
        if max_total_tokens and session_model:
            model_usage[session_model]['inputTokens'] += max_total_tokens.get('input_tokens', 0)
            model_usage[session_model]['outputTokens'] += max_total_tokens.get('output_tokens', 0)
            model_usage[session_model]['cachedInputTokens'] += max_total_tokens.get('cached_input_tokens', 0)
            model_usage[session_model]['reasoningTokens'] += max_total_tokens.get('reasoning_output_tokens', 0)
        elif max_total_tokens:
            model_usage['unknown']['inputTokens'] += max_total_tokens.get('input_tokens', 0)
            model_usage['unknown']['outputTokens'] += max_total_tokens.get('output_tokens', 0)
            model_usage['unknown']['cachedInputTokens'] += max_total_tokens.get('cached_input_tokens', 0)
            model_usage['unknown']['reasoningTokens'] += max_total_tokens.get('reasoning_output_tokens', 0)

    except Exception as e:
        pass

# Convert daily_activity to sorted list
daily_list = []
for date in sorted(daily_activity.keys()):
    d = daily_activity[date]
    daily_list.append({
        'date': date,
        'messageCount': d['messageCount'],
        'sessionCount': d['sessionCount'],
    })

result = {
    'provider': 'codex',
    'totalSessions': total_sessions,
    'totalMessages': sum(d['messageCount'] for d in daily_list),
    'firstSessionDate': first_date or '',
    'hourCounts': dict(hour_counts),
    'dailyActivity': daily_list,
    'modelUsage': {k: dict(v) for k, v in model_usage.items()},
}

json.dump(result, sys.stdout, indent=2)
" > "$CODEX_FILE"
  echo "  ✅ Codex: Found $(python3 -c "import json; d=json.load(open('$CODEX_FILE')); print(d['totalSessions'])" 2>/dev/null || echo '?') sessions"
else
  echo "  ⏭️  Codex: No data found at ~/.codex/sessions"
  echo '{"provider":"codex","totalSessions":0,"totalMessages":0,"dailyActivity":[],"modelUsage":{}}' > "$CODEX_FILE"
fi

###############################################################################
# 3. Gemini CLI — $GEMINI_DIR/tmp/*/chats/*.json
###############################################################################
GEMINI_FILE="$TMPDIR_VP/gemini.json"

if [[ -d "$GEMINI_DIR/tmp" ]]; then
  echo "📦 Collecting Gemini CLI data..."
  python3 -c "
import json, os, glob, sys
from datetime import datetime
from collections import defaultdict

gemini_dir = os.path.join(os.environ.get('GEMINI_DIR'), 'tmp')
chat_files = sorted(glob.glob(os.path.join(gemini_dir, '*/chats/*.json'), recursive=True))

total_sessions = 0
total_messages = 0
daily_activity = defaultdict(lambda: {'messageCount': 0, 'sessionCount': 0})
model_usage = defaultdict(lambda: {
    'inputTokens': 0, 'outputTokens': 0,
    'cachedTokens': 0, 'thoughtTokens': 0
})
hour_counts = defaultdict(int)
first_date = None

for cf in chat_files:
    try:
        with open(cf) as f:
            data = json.load(f)

        messages = data.get('messages', [])
        if not messages:
            continue

        total_sessions += 1
        session_date = None

        # Get session start time
        start_time = data.get('startTime', '')
        if start_time:
            try:
                dt = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
                session_date = dt.strftime('%Y-%m-%d')
                hour_counts[str(dt.hour)] += 1
                if first_date is None or session_date < first_date:
                    first_date = session_date
            except:
                pass

        # If no startTime, try first message timestamp
        if not session_date and messages:
            ts = messages[0].get('timestamp', '')
            if ts:
                try:
                    dt = datetime.fromisoformat(ts.replace('Z', '+00:00'))
                    session_date = dt.strftime('%Y-%m-%d')
                    hour_counts[str(dt.hour)] += 1
                    if first_date is None or session_date < first_date:
                        first_date = session_date
                except:
                    pass

        for msg in messages:
            total_messages += 1
            if session_date:
                daily_activity[session_date]['messageCount'] += 1

            # Token data is on gemini-type messages
            tokens = msg.get('tokens', {})
            if tokens:
                model = msg.get('model', 'unknown')
                model_usage[model]['inputTokens'] += tokens.get('input', 0)
                model_usage[model]['outputTokens'] += tokens.get('output', 0)
                model_usage[model]['cachedTokens'] += tokens.get('cached', 0)
                model_usage[model]['thoughtTokens'] += tokens.get('thoughts', 0)

        if session_date:
            daily_activity[session_date]['sessionCount'] += 1

    except Exception as e:
        pass

daily_list = []
for date in sorted(daily_activity.keys()):
    d = daily_activity[date]
    daily_list.append({
        'date': date,
        'messageCount': d['messageCount'],
        'sessionCount': d['sessionCount'],
    })

result = {
    'provider': 'gemini',
    'totalSessions': total_sessions,
    'totalMessages': total_messages,
    'firstSessionDate': first_date or '',
    'hourCounts': dict(hour_counts),
    'dailyActivity': daily_list,
    'modelUsage': {k: dict(v) for k, v in model_usage.items()},
}

json.dump(result, sys.stdout, indent=2)
" > "$GEMINI_FILE"
  echo "  ✅ Gemini: Found $(python3 -c "import json; d=json.load(open('$GEMINI_FILE')); print(d['totalSessions'])" 2>/dev/null || echo '?') sessions"
else
  echo "  ⏭️  Gemini: No data found at ~/.gemini/tmp"
  echo '{"provider":"gemini","totalSessions":0,"totalMessages":0,"dailyActivity":[],"modelUsage":{}}' > "$GEMINI_FILE"
fi

###############################################################################
# 4. Combine into profile-data.json
###############################################################################
echo ""
echo "📊 Combining data..."

python3 -c "
import json, sys, os
from datetime import datetime

claude = json.load(open('$CLAUDE_FILE'))
codex = json.load(open('$CODEX_FILE'))
gemini = json.load(open('$GEMINI_FILE'))

profile = {
    'version': 1,
    'generatedAt': datetime.utcnow().isoformat() + 'Z',
    'providers': {
        'claude': claude,
        'codex': codex,
        'gemini': gemini,
    }
}

json.dump(profile, sys.stdout, indent=2)
" > "$OUTPUT"

echo "✅ Profile data written to: $OUTPUT"
echo ""

# Quick summary
python3 -c "
import json
d = json.load(open('$OUTPUT'))
print('📈 Quick Summary:')
total_sessions = sum(d['providers'][p]['totalSessions'] for p in d['providers'])
total_messages = sum(d['providers'][p]['totalMessages'] for p in d['providers'])
print(f'   Total Sessions: {total_sessions}')
print(f'   Total Messages: {total_messages}')
for p in d['providers']:
    pd = d['providers'][p]
    if pd['totalSessions'] > 0:
        models = ', '.join(pd.get('modelUsage', {}).keys())
        print(f'   {p.title()}: {pd[\"totalSessions\"]} sessions — Models: {models or \"N/A\"}')
"
