import { cx } from '../styled-system/css'
// Nothing comes from styled-system yet: cx comes from where the app's Panda
// config writes it
export const Card = () => <div className={cx('dark', classes())} />
