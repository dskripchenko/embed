/** dist/bundles/sheet.js — the spreadsheet plugin alone, with Vue and the sheet package inside; joins any other bundle on the page. */
import { bootBundle } from '../bundleBoot'
import { PLUGIN_STYLES } from '../core/plugins'
import { STYLES } from './styles'
import * as sheet from '../plugins/sheet'

bootBundle({ sheet }, PLUGIN_STYLES.sheet.map((id) => [id, STYLES[id as keyof typeof STYLES]] as const))
