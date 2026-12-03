function Footer() {
  return (
    <>
      <footer className="w-full border-t border-slate-200/60 bg-white/50 py-4 sm:py-6 px-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} StockFlow. All rights reserved.
      </footer>
    </>
  );
}

export default Footer;
