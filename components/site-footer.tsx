"use client";
import { useEffect, useState } from "react";
import { authUrl, isSignedIn, startHosting } from "./auth";
import { readHostProfile } from "./host";
import Wordmark from "./wordmark";

/** The end of every guest page: what Eventloop is, where to go, and that it is a demo. Styles: .el-foot in app/explore-header.css. */
export default function SiteFooter() {
  const [hostLink, setHostLink] = useState(authUrl("/", { mode: "signup", host: true }));
  useEffect(() => {
    if (isSignedIn()) setHostLink(readHostProfile() ? "/organizer" : "/organizer/setup");
  }, []);
  return (
    <footer className="el-foot">
      <div className="el-foot__in">
        <div className="el-foot__about">
          <a href="/">
            <Wordmark />
          </a>
          <p>Small events in Madrid. Come with friends or on your own.</p>
        </div>
        <nav aria-label="Footer">
          <div>
            <h2>Go out</h2>
            <a href="/">Tonight</a>
            <a href="/?when=weekend">This weekend</a>
            <a href="/?when=all&solo=1">No plus-one needed</a>
          </div>
          <div>
            <h2>Yours</h2>
            <a href="/saved">Saved</a>
            <a href="/my-tickets">Tickets</a>
          </div>
          <div>
            <h2>Hosting</h2>
            <a
              href={hostLink}
              onClick={(e) => {
                // With a host profile the link opens the workspace, which needs the hosting role.
                if (hostLink === "/organizer") {
                  e.preventDefault();
                  startHosting();
                  window.location.assign(hostLink);
                }
              }}
            >
              Host an event
            </a>
          </div>
        </nav>
        <p className="el-foot__demo">A portfolio demo. The events and people are made up.</p>
      </div>
    </footer>
  );
}
