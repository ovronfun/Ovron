import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'node_modules', 'promo-video'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  reactHooks.configs.flat.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'Identifier[name=/^(approve|increaseAllowance|setApprovalForAll|permit|eth_sign|eth_signTypedData_v4|createTransferInstruction|createTransferCheckedInstruction|createCloseAccountInstruction)$/]',
          message: 'Forbidden approval, typed-data signing, or SPL transfer/close symbol in src/.',
        },
        {
          selector:
            'Literal[value=/^(approve|increaseAllowance|setApprovalForAll|permit|eth_sign|eth_signTypedData_v4|createTransferInstruction|createTransferCheckedInstruction|createCloseAccountInstruction)$/]',
          message: 'Forbidden approval, typed-data signing, or SPL transfer/close literal in src/.',
        },
      ],
    },
  },
  {
    files: ['src/lib/log.ts'],
    rules: {
      'no-console': 'off',
    },
  },
)
