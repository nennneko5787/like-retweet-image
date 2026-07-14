import LikeRetweetGenerator from './_components/LikeRetweetGenerator';
import styles from './page.module.css';

export default function Page() {
  return (
    <>
      <header className={styles.header}>
        <h1 className={styles.title}>Like / Retweet 画像ジェネレーター</h1>
        <p className={styles.subtitle}>
          2枚の画像を選ぶだけで、Xでよく見るあの画像を生成できます
        </p>
      </header>
      <main className={styles.container}>
        <LikeRetweetGenerator />
      </main>
      <footer className={styles.footer}>
        <small>画像はすべてブラウザ内で処理されます。サーバーへ送信されません。</small>
      </footer>
    </>
  );
}
