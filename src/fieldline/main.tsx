import { dismiss } from "../therapists/motion";
import { contact } from "../therapists/contact";
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { ArrowRightIcon, ArrowUpIcon, CaretDownIcon, MapPinIcon, VideoCameraIcon, XIcon } from "@phosphor-icons/react";
import { copy } from "./copy";
import teamPhoto from "./noa-and-amir-daylight.webp";
import roomPhoto from "./meeting-room.webp";
import "./style.css";

function Fieldline() {
  const callDialog = useRef<HTMLDialogElement>(null);
  const example = useRef<HTMLDetailsElement>(null);

  // A direct visit can resolve the fragment before React has mounted the sections.
  useEffect(() => {
    const fragment = window.location.hash;
    const section = document.getElementById(fragment.slice(1));
    if (!section) return;
    void document.fonts.ready.then(() => {
      if (window.location.hash === fragment) {
        section.focus({ preventScroll: true });
        section.scrollIntoView({ block: "start" });
      }
    });
  }, []);

  function previewCall(event: React.MouseEvent<HTMLButtonElement>) {
    // Let the native dialog restore focus without a later close event stealing it from a new link.
    event.currentTarget.focus({ preventScroll: true });
    if (example.current) example.current.open = false;
    callDialog.current?.showModal();
  }

  return (
    <>
      <a className="fl-skip" href="#main">{copy.skip}</a>
      <header id="top" className="fl-header fl-wrap" tabIndex={-1}>
        <a className="fl-brand" href="#top">{copy.brand}</a>
        <nav className="fl-nav" aria-label={copy.navigation}>
          <a href="./about/">{copy.navAbout}</a>
          <a href="#meet">{copy.navMeet}</a>
          <a href="#assessment">{copy.navProcess}</a>
          <a href="#report">{copy.navReport}</a>
          <a href="#fees">{copy.navFees}</a>
          <a href="#questions">{copy.navAnswers}</a>
        </nav>
        <a className="note-link" href="#contact">{copy.navContact}</a>
      </header>

      <main id="main" tabIndex={-1} className="fl-wrap">
        <section id="start" className="fl-hero" aria-labelledby="page-heading" tabIndex={-1}>
          <div className="fl-hero-copy">
            <p className="fl-audience">{copy.audience}</p>
            <h1 id="page-heading">{copy.heroHeading[0]}<br />{copy.heroHeading[1]}</h1>
            <p className="fl-intro">{copy.introduction}</p>
            <button className="fl-button" type="button" onClick={previewCall} aria-haspopup="dialog">
              {copy.callAction}<ArrowRightIcon className="fl-inline-arrow" aria-hidden="true" weight="bold" />
            </button>
            <p className="fl-call-logistics">{copy.callLogistics}</p>
            <a className="fl-location-link" href="#meet"><MapPinIcon aria-hidden="true" />{copy.locationLink}</a>
          </div>
          <figure className="fl-portrait">
            <img src={teamPhoto} width="1440" height="960" fetchPriority="high" alt={copy.portraitAlt} />
            <figcaption>{copy.portraitCaption}</figcaption>
          </figure>
        </section>

        <section className="fl-scenarios" aria-labelledby="cases-title">
          <h2 id="cases-title">{copy.situations}</h2>
          <div>
            {copy.cases.map(({ label, question, note }) => (
              <article key={label}>
                <h3>{label}</h3>
                <blockquote>{question}</blockquote>
                <p>{note}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="fl-people" aria-labelledby="people-heading">
          <h2 id="people-heading">{copy.peopleHeading}</h2>
          <div className="fl-people-grid">
            {copy.people.map(({name, role, note}, index) => (
              <article key={name}>
                <h3><a className="fl-person" href={index === 0 ? "./about/#noa" : "./about/#amir"}>{name}</a></h3>
                <p className="fl-role">{role}</p>
                <p>{note}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="meet" className="fl-meeting" aria-labelledby="meet-heading" tabIndex={-1}>
          <div className="fl-meeting-copy">
            <h2 id="meet-heading">{copy.meetingHeading}</h2>
            <div className="fl-meeting-options">
              <div>
                <MapPinIcon aria-hidden="true" />
                <h3>{copy.officeHeading}</h3>
                <p>{copy.office}</p>
              </div>
              <div>
                <VideoCameraIcon aria-hidden="true" />
                <h3>{copy.onlineHeading}</h3>
                <p>{copy.online}</p>
              </div>
            </div>
          </div>
          <img className="fl-room" src={roomPhoto} width="1000" height="667" alt={copy.roomAlt} />
        </section>

        <section id="assessment" className="fl-process fl-split" aria-labelledby="process-heading" tabIndex={-1}>
          <div className="fl-section-lead">
            <h2 id="process-heading">{copy.processHeading}</h2>
            <p>{copy.processIntro}</p>
            <a className="fl-link" href="#fees">{copy.linkFees}</a>
          </div>
          <div className="fl-steps">
            {copy.steps.map(({title, body}, index) => (
              <details key={title} name="assessment-steps" open={index === 0}>
                <summary>
                  <span className="fl-step-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <span>{title}</span>
                  <CaretDownIcon aria-hidden="true" />
                </summary>
                <p>{body}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="fl-split fl-report" id="report" aria-labelledby="report-title" tabIndex={-1}>
          <div className="fl-section-lead">
            <h2 id="report-title">{copy.report}</h2>
            <p>{copy.reportIntro}</p>
          </div>
          <figure>
            <figcaption>{copy.reportCaption}</figcaption>
            <dl>
              {copy.reportExamples.map(([label, example]) => (
                <div key={example}>
                  <dt>{label}</dt>
                  <dd>{example}</dd>
                </div>
              ))}
            </dl>
          </figure>
        </section>

        <section id="fees" className="fl-fees fl-split" aria-labelledby="fees-heading" tabIndex={-1}>
          <div className="fl-section-lead">
            <h2 id="fees-heading">{copy.feesHeading}</h2>
            <p>{copy.feeIntro}</p>
            <a className="fl-link" href="#report">{copy.linkReport}</a>
          </div>
          <dl className="fl-prices">
            <div>
              <dt>{copy.callFeeTitle}</dt>
              <dd className="fl-price">{copy.callFee}</dd>
              <dd className="fl-price-detail">{copy.callFeeDetail}</dd>
            </div>
            <div>
              <dt>{copy.assessmentFeeTitle}</dt>
              <dd className="fl-price"><bdi dir="ltr">₪3,200–₪4,500</bdi></dd>
              <dd className="fl-price-detail">{copy.assessmentFeeDetail}</dd>
            </div>
          </dl>
        </section>

        <section className="fl-split" id="questions" aria-labelledby="questions-title" tabIndex={-1}>
          <div>
            <h2 id="questions-title">{copy.questions}</h2>
            <button className="fl-link" type="button" onClick={previewCall} aria-haspopup="dialog">{copy.linkCall}</button>
          </div>
          <div className="fl-steps fl-answers">
            {copy.answers.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  <span>{question}</span>
                  <CaretDownIcon aria-hidden="true" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section id="contact" className="practice-note" data-practice="fieldline" aria-labelledby="contact-title" tabIndex={-1} ref={contact} />
      </main>

      <footer className="fl-footer fl-wrap">
        <div>
          <p className="fl-footer-brand">{copy.brand}</p>
          <p>{copy.footerLocation}</p>
        </div>
        <a href="#top">{copy.backToTop}<ArrowUpIcon aria-hidden="true" /></a>
      </footer>

      <dialog
        className="fl-dialog"
        ref={callDialog}
        aria-labelledby="call-heading"
        aria-describedby="call-notice"
      >
        <div className="fl-dialog-top">
          <h2 id="call-heading">{copy.dialogHeading}</h2>
          <button className="fl-close" type="button" aria-label={copy.close} onClick={() => dismiss(callDialog.current)}>
            <XIcon aria-hidden="true" />
          </button>
        </div>
        <p id="call-notice" className="fl-dialog-notice">{copy.dialogNotice}</p>
        <p className="fl-dialog-intro">{copy.dialogIntro}</p>
        <details className="fl-call-details" ref={example}>
          <summary>
            <CaretDownIcon aria-hidden="true" />
            <span>{copy.dialogQuestion}</span>
          </summary>
          <p>{copy.dialogAnswer}</p>
        </details>
      </dialog>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Fieldline />);
