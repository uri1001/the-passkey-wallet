#!/bin/bash

# Script to setup environment file based on .env.pass.<instance> and .env.default
# Adheres to Clean Code principles by being clear, focused, and using standard utilities.

# Exit immediately if a command exits with a non-zero status.
set -e

# --- Color Definitions ---
C_RESET='\033[0m'
C_RED='\033[0;31m'
C_GREEN='\033[0;32m'
C_YELLOW='\033[0;33m'
C_BLUE='\033[0;34m'

# --- Configuration ---
# Determine the base directory of the project
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
BASE_DIR=$(cd "$SCRIPT_DIR/.." && pwd)

ENV_DEFAULT_FILE="$BASE_DIR/.env.default"

# --- Helper Functions ---
print_usage() {
  echo -e "${C_RED}Usage: $0 <instance_name> <repository_name> <environment> [secure] [quiet|-q]${C_RESET}"
  echo -e "  ${C_YELLOW}<instance_name>:${C_RESET}    Instance/company identifier (e.g., prysm, commly, ...)."
  echo -e "  ${C_YELLOW}                   ${C_RESET}Uses .env.pass.<instance> file, falls back to .env.pass if not found."
  echo -e "  ${C_YELLOW}<repository_name>:${C_RESET} Repository name (must contain 'server' or 'client')."
  echo -e "  ${C_YELLOW}<environment>:${C_RESET}      Target environment (development, preview, production)."
  echo -e "  ${C_YELLOW}[secure]:${C_RESET}            Optional flag to include sensitive variables (default: false)."
  echo -e "  ${C_YELLOW}[quiet|-q]:${C_RESET}          Optional flag to suppress informational messages (default: false)."
  exit 1
}

# --- Argument Parsing and Validation ---
if [ "$#" -lt 3 ] || [ "$#" -gt 5 ]; then
  echo -e "${C_RED}Error: Invalid number of arguments. Expected <instance_name>, <repository_name>, and <environment>.${C_RESET}" >&2
  print_usage
fi

COMPANY_NAME_ARG=$1
REPOSITORY_NAME_ARG=$2
ENVIRONMENT_ARG=$3
FLAG_ARG_4="${4:-}" # optional fourth argument
FLAG_ARG_5="${5:-}" # optional fifth argument

# Determine secure mode (check both 4th and 5th arguments)
SECURE_MODE=false
if [ "$FLAG_ARG_4" == "secure" ] || [ "$FLAG_ARG_5" == "secure" ]; then
  SECURE_MODE=true
fi

# Determine quiet mode (check both 4th and 5th arguments)
QUIET_MODE=false
if [ "$FLAG_ARG_4" == "quiet" ] || [ "$FLAG_ARG_4" == "-q" ] || [ "$FLAG_ARG_5" == "quiet" ] || [ "$FLAG_ARG_5" == "-q" ]; then
  QUIET_MODE=true
fi

# Informational echo about secure mode
if [ "$QUIET_MODE" = false ]; then
  if [ "$SECURE_MODE" = true ]; then
    echo -e "${C_BLUE}Running in SECURE mode: all variables will be processed.${C_RESET}"
  else
    echo -e "${C_BLUE}Running in NON-SECURE mode: sensitive variables will be skipped.${C_RESET}"
  fi
fi

# Determine APP_TYPE_ARG from REPOSITORY_NAME_ARG
APP_TYPE_ARG=""
if [[ "$REPOSITORY_NAME_ARG" == *server* ]]; then
  APP_TYPE_ARG="server"
elif [[ "$REPOSITORY_NAME_ARG" == *client* ]]; then
  APP_TYPE_ARG="client"
else
  echo -e "${C_RED}Error: Repository name '$REPOSITORY_NAME_ARG' must contain either 'server' or 'client'.${C_RESET}" >&2
  print_usage
fi

# Validate the environment argument (now same for both app_types)
case "$ENVIRONMENT_ARG" in
  development|preview|production)
    # Valid environment, proceed
    ;;
  *)
    echo -e "${C_RED}Error: Invalid environment '$ENVIRONMENT_ARG'. Must be one of: development, preview, production.${C_RESET}" >&2
    print_usage
    ;;
esac

# Convert arguments to uppercase for variable construction and header
COMPANY_NAME_UC=$(echo "$COMPANY_NAME_ARG" | tr '[:lower:]' '[:upper:]')
REPOSITORY_NAME_UC=$(echo "$REPOSITORY_NAME_ARG" | tr '[:lower:]' '[:upper:]')
APP_TYPE_PREFIX_UC=$(echo "$APP_TYPE_ARG" | tr '[:lower:]' '[:upper:]') # SERVER or CLIENT
ENVIRONMENT_UC=$(echo "$ENVIRONMENT_ARG" | tr '[:lower:]' '[:upper:]')

# Select output file name depending on secure mode
if [ "$SECURE_MODE" = true ]; then
  # Special case: client repos in development + secure mode → .env.local
  if [ "$APP_TYPE_ARG" == "client" ] && [ "$ENVIRONMENT_ARG" == "development" ]; then
    OUTPUT_ENV_FILE="$BASE_DIR/.env.local"
  else
    OUTPUT_ENV_FILE="$BASE_DIR/.env"
  fi
else
  OUTPUT_ENV_FILE="$BASE_DIR/.env.$ENVIRONMENT_ARG"
fi

# Remove existing output file only in non-secure mode
if [ "$SECURE_MODE" = false ] && [ -f "$OUTPUT_ENV_FILE" ]; then
  rm "$OUTPUT_ENV_FILE"
  echo -e "${C_BLUE}Removed existing $OUTPUT_ENV_FILE to regenerate it.${C_RESET}"
fi

# --- File Existence Checks ---
if [ ! -f "$ENV_DEFAULT_FILE" ]; then
  echo -e "${C_RED}Error: Default environment file not found: $ENV_DEFAULT_FILE${C_RESET}" >&2
  exit 1
fi

# Check for instance-specific .env.pass.<instance> file in studio/.pass directory
PASS_DIR="$BASE_DIR/../.pass"
INSTANCE_ENV_PASS="$PASS_DIR/.env.pass.$COMPANY_NAME_ARG"
FALLBACK_ENV_PASS="$PASS_DIR/.env.pass"

if [ -f "$INSTANCE_ENV_PASS" ]; then
  ENV_PASS_FILE="$INSTANCE_ENV_PASS"
  if [ "$QUIET_MODE" = false ]; then
    echo -e "${C_BLUE}Info: Using instance-specific pass file: $ENV_PASS_FILE${C_RESET}"
  fi
elif [ -f "$FALLBACK_ENV_PASS" ]; then
  ENV_PASS_FILE="$FALLBACK_ENV_PASS"
  echo -e "${C_YELLOW}Warning: Instance-specific pass file '.env.pass.$COMPANY_NAME_ARG' not found. Using fallback: $ENV_PASS_FILE${C_RESET}" >&2
else
  echo -e "${C_YELLOW}Warning: Pass environment file not found in any of these locations:${C_RESET}" >&2
  echo -e "${C_YELLOW}  - Instance-specific: $INSTANCE_ENV_PASS${C_RESET}" >&2
  echo -e "${C_YELLOW}  - Fallback: $FALLBACK_ENV_PASS${C_RESET}" >&2
  echo -e "${C_YELLOW}Environment variables not updated. Using existing .env files in repository.${C_RESET}" >&2
  exit 0
fi

if [ "$QUIET_MODE" = false ]; then
  echo -e "${C_BLUE}Setting up environment for Company: $COMPANY_NAME_ARG, Repository: $REPOSITORY_NAME_ARG (App Type: $APP_TYPE_ARG), Environment: $ENVIRONMENT_ARG${C_RESET}"
  echo -e "${C_BLUE}Input template: $ENV_DEFAULT_FILE${C_RESET}"
  echo -e "${C_BLUE}Pass values source: $ENV_PASS_FILE${C_RESET}"
  echo -e "${C_BLUE}Output file: $OUTPUT_ENV_FILE${C_RESET}"
fi

# Create or truncate the output file
> "$OUTPUT_ENV_FILE"

# --- Main Processing Logic ---
PLACEHOLDER_HEADER_LINE="#### COMPANY - REPOSITORY - ENVIRONMENT"
DYNAMIC_HEADER_LINE="#### ${COMPANY_NAME_UC} - ${REPOSITORY_NAME_UC} - ${ENVIRONMENT_UC}"

while IFS= read -r line || [ -n "$line" ]; do
  # Trim current line from .env.default for accurate comparison
  TRIMMED_LINE=$(echo "$line" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')

  if [ "$TRIMMED_LINE" == "$PLACEHOLDER_HEADER_LINE" ]; then
    # Replace the placeholder header with the dynamic one
    echo "$DYNAMIC_HEADER_LINE" >> "$OUTPUT_ENV_FILE"
  # Preserve other comments and empty lines
  elif [[ "$line" =~ ^[[:space:]]*#.* ]] || [[ "$line" =~ ^[[:space:]]*$ ]]; then
    echo "$line" >> "$OUTPUT_ENV_FILE"
  # Process variable assignments
  elif [[ "$line" =~ ^[[:space:]]*([A-Za-z_][A-Za-z0-9_]*)[[:space:]]*=[[:space:]]*(.*)[[:space:]]*$ ]]; then
    DEFAULT_KEY_FROM_FILE="${BASH_REMATCH[1]}"
    KEY_FOR_GLOBAL_LOOKUP="$DEFAULT_KEY_FROM_FILE"

    if [ "$APP_TYPE_ARG" == "client" ] && [[ "$DEFAULT_KEY_FROM_FILE" == NEXT_PUBLIC_* ]]; then
      KEY_FOR_GLOBAL_LOOKUP="${DEFAULT_KEY_FROM_FILE#NEXT_PUBLIC_}"
      if [ "$QUIET_MODE" = false ]; then
        echo -e "  ${C_BLUE}[INFO]${C_RESET} Client app type: Stripping 'NEXT_PUBLIC_' from '${DEFAULT_KEY_FROM_FILE}' for global lookup. Will search using base key '${KEY_FOR_GLOBAL_LOOKUP}'."
      fi
    fi

    # Special handling for PORT variable - inherit from {APP_TYPE}_ACCOUNT_PORT
    if [ "$DEFAULT_KEY_FROM_FILE" == "PORT" ]; then
      ACCOUNT_PORT_KEY="${APP_TYPE_PREFIX_UC}_ACCOUNT_PORT"
      ACCOUNT_PORT_VALUE_LINE=$(grep -E "^[[:space:]]*${ACCOUNT_PORT_KEY}[[:space:]]*=" "$ENV_PASS_FILE" || true)
      if [ -n "$ACCOUNT_PORT_VALUE_LINE" ]; then
        VALUE_AFTER_EQUALS=$(echo "$ACCOUNT_PORT_VALUE_LINE" | cut -d '=' -f 2-)
        VALUE_NO_COMMENT=$(echo "$VALUE_AFTER_EQUALS" | sed 's/[[:space:]]*#.*//')
        VALUE_FIRST_LINE_ONLY=$(echo "$VALUE_NO_COMMENT" | head -n 1)
        TRIMMED_FIRST_LINE=$(echo "$VALUE_FIRST_LINE_ONLY" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')
        PORT_VALUE=$(echo "$TRIMMED_FIRST_LINE" | tr -d '\n\r')
        echo "${DEFAULT_KEY_FROM_FILE}=${PORT_VALUE}" >> "$OUTPUT_ENV_FILE"
        echo -e "  ${C_GREEN}[OK]${C_RESET} Mapped 'PORT' from '${ACCOUNT_PORT_KEY}' (value: ${PORT_VALUE})"
        continue
      fi
    fi

    GLOBAL_VALUE_LINE_MATCH=""
    USED_GLOBAL_KEY_FOR_LOGGING=""
    POTENTIAL_KEYS_TRIED=""

    KEY_PATTERNS=(
        "${COMPANY_NAME_UC}_${KEY_FOR_GLOBAL_LOOKUP}_${ENVIRONMENT_UC}"
        "${KEY_FOR_GLOBAL_LOOKUP}_${ENVIRONMENT_UC}"
        "${COMPANY_NAME_UC}_${KEY_FOR_GLOBAL_LOOKUP}"
        "${APP_TYPE_PREFIX_UC}_${KEY_FOR_GLOBAL_LOOKUP}"
        "${COMPANY_NAME_UC}_${APP_TYPE_PREFIX_UC}_${KEY_FOR_GLOBAL_LOOKUP}"
        "${APP_TYPE_PREFIX_UC}_${KEY_FOR_GLOBAL_LOOKUP}_${ENVIRONMENT_UC}"
        "${KEY_FOR_GLOBAL_LOOKUP}"
    )

    PREVIOUS_KEY_TRIED=""
    for CURRENT_KEY_TO_TRY in "${KEY_PATTERNS[@]}"; do
        if [ -z "$CURRENT_KEY_TO_TRY" ]; then continue; fi
        if [ -n "$PREVIOUS_KEY_TRIED" ]; then
             if [ "$QUIET_MODE" = false ]; then
               echo -e "  ${C_BLUE}[INFO]${C_RESET} Pass key '${PREVIOUS_KEY_TRIED}' not found. Trying '${CURRENT_KEY_TO_TRY}'..."
             fi
        fi
        if [ -z "$POTENTIAL_KEYS_TRIED" ]; then POTENTIAL_KEYS_TRIED="'${CURRENT_KEY_TO_TRY}'"; else POTENTIAL_KEYS_TRIED+=", '${CURRENT_KEY_TO_TRY}'"; fi
        GLOBAL_VALUE_LINE_MATCH=$(grep -E "^[[:space:]]*${CURRENT_KEY_TO_TRY}[[:space:]]*=" "$ENV_PASS_FILE" || true)
        if [ -n "$GLOBAL_VALUE_LINE_MATCH" ]; then
            USED_GLOBAL_KEY_FOR_LOGGING="$CURRENT_KEY_TO_TRY"
            break
        fi
        PREVIOUS_KEY_TRIED="$CURRENT_KEY_TO_TRY"
    done

    if [ -n "$GLOBAL_VALUE_LINE_MATCH" ]; then
      VALUE_AFTER_EQUALS=$(echo "$GLOBAL_VALUE_LINE_MATCH" | cut -d '=' -f 2-)
      VALUE_NO_COMMENT=$(echo "$VALUE_AFTER_EQUALS" | sed 's/[[:space:]]*#.*//')
      VALUE_FIRST_LINE_ONLY=$(echo "$VALUE_NO_COMMENT" | head -n 1)
      TRIMMED_FIRST_LINE=$(echo "$VALUE_FIRST_LINE_ONLY" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')
      FINAL_GLOBAL_VALUE=$(echo "$TRIMMED_FIRST_LINE" | tr -d '\n\r')

      # Before processing sensitive variables, optionally skip them in non-secure mode
      if [ "$SECURE_MODE" = false ]; then
        UPPER_KEY="$(echo "$DEFAULT_KEY_FROM_FILE" | tr '[:lower:]' '[:upper:]')"
        if echo "$UPPER_KEY" | grep -E -q "TOKEN|SECRET|KEY|PASS|PASSWORD|ID|SID|IDENTIFIER|USER|DATABASE"; then
          echo -e "  ${C_YELLOW}[WARN]${C_RESET} Skipping sensitive variable '${DEFAULT_KEY_FROM_FILE}' in non-secure mode."
          echo "${DEFAULT_KEY_FROM_FILE}=" >> "$OUTPUT_ENV_FILE"
          continue
        fi
      fi

      echo "${DEFAULT_KEY_FROM_FILE}=${FINAL_GLOBAL_VALUE}" >> "$OUTPUT_ENV_FILE"
      echo -e "  ${C_GREEN}[OK]${C_RESET} Mapped '${DEFAULT_KEY_FROM_FILE}' from pass '${USED_GLOBAL_KEY_FOR_LOGGING}'"
    else
      echo -e "  ${C_YELLOW}[WARN]${C_RESET} Pass key for '${DEFAULT_KEY_FROM_FILE}' not found (tried ${POTENTIAL_KEYS_TRIED}). Setting to empty." >&2
      echo "${DEFAULT_KEY_FROM_FILE}=" >> "$OUTPUT_ENV_FILE"
    fi
  else
    # This case handles lines that are not comments, not empty, and not variable assignments.
    # These lines are copied as-is. This could include multi-line variable definitions if any.
    echo "$line" >> "$OUTPUT_ENV_FILE"
    if [ "$QUIET_MODE" = false ]; then
      echo -e "  ${C_BLUE}[INFO]${C_RESET} Copied line as-is (not a comment, empty, or parsable KEY=value): ${line}"
    fi
  fi
done < "$ENV_DEFAULT_FILE"

echo -e "${C_GREEN}Environment setup complete. Generated file: $OUTPUT_ENV_FILE${C_RESET}"
echo -e "${C_BLUE}Please review the contents of the generated file.${C_RESET}"

# Make the script executable after creation (optional, can be done manually)
# chmod +x "$BASE_DIR/script/env.sh" 