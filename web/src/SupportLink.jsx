import React from "react";

export default function SupportLink({ t, className, children }) {
  return <a className={className} href="https://ko-fi.com/mpinto" target="_blank"
    rel="noopener noreferrer" title={t("supportKicker")}>
    {children}{t("supportCta")}
  </a>;
}
