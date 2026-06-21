import { useContext } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFileArrowDown, faGraduationCap, faBriefcase } from '@fortawesome/free-solid-svg-icons';
import {
  educationDetailsEng,
  educationDetailsHun,
  experienceDetailsEng,
  experienceDetailsHun,
  competenciesEng,
  competenciesHun,
  techStack,
} from '../config/personalConfig';
import { FormattedMessage } from 'react-intl';
import { Context } from "./LanguageWrapper";

const Resume = () => {
  const context = useContext(Context);
  const isHu = context.locale.includes('hu');
  const educationDetails = isHu ? educationDetailsHun : educationDetailsEng;
  const experienceDetails = isHu ? experienceDetailsHun : experienceDetailsEng;
  const competencies = isHu ? competenciesHun : competenciesEng;

  return (
    <section id="resume" className="section-padding text-uni-text">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-center text-3xl sm:text-4xl tracking-tight font-bold pb-10">
          <FormattedMessage id="resumeResume" defaultMessage="Resume" />
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Education */}
          <div>
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <FontAwesomeIcon icon={faGraduationCap} className="text-uni-palette" />
              <FormattedMessage id="resumeEducation" defaultMessage="Education" />
            </h3>
            <div className="space-y-4">
              {educationDetails.map((value, index) => (
                <div key={index} className="glass-card rounded-xl p-5 card-hover">
                  <span className="badge mb-2">{value.yearRange}</span>
                  <h4 className="font-semibold text-base mt-2">{value.title}</h4>
                  <p className="text-uni-palette text-sm">{value.place}</p>
                  <p className="text-uni-muted text-sm mt-2">{value.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Experience */}
          <div>
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <FontAwesomeIcon icon={faBriefcase} className="text-uni-palette" />
              <FormattedMessage id="resumeExperience" defaultMessage="Experience" />
            </h3>
            <div className="space-y-4">
              {experienceDetails.map((value, index) => (
                <div key={index} className="glass-card rounded-xl p-5 card-hover">
                  <span className="badge mb-2">{value.yearRange}</span>
                  <h4 className="font-semibold text-base mt-2">{value.title}</h4>
                  <p className="text-uni-palette text-sm">{value.place}</p>
                  <p className="text-uni-muted text-sm mt-2">{value.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Core competencies — high-value, not a framework checklist */}
        <h3 className="text-xl font-bold pt-10 pb-6 flex items-center gap-2">
          <FormattedMessage id="resumeCompetencies" defaultMessage="Core competencies" />
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {competencies.map((c, index) => (
            <div key={index} className="glass-card rounded-xl p-5 card-hover flex flex-col">
              <h4 className="font-semibold text-base min-h-[3rem] flex items-center">{c.title}</h4>
              <p className="text-uni-muted text-sm mt-1 leading-relaxed">{c.desc}</p>
            </div>
          ))}
        </div>

        {/* Secondary tech stack */}
        <h4 className="text-sm font-semibold uppercase tracking-wider text-uni-muted pt-8 pb-3">
          <FormattedMessage id="techStackLabel" defaultMessage="Also working with" />
        </h4>
        <div className="flex flex-wrap gap-2">
          {techStack.map((tech) => (
            <span
              key={tech}
              className="text-xs font-medium px-3 py-1 rounded-full bg-uni-card text-uni-muted ring-1 ring-uni-border"
            >
              {tech}
            </span>
          ))}
        </div>

        <div className="flex justify-center pt-8 pb-4">
          <a href="/Janos_Meszaros_Resume_27_09_2024_Software.pdf" download className="btn-primary">
            <FormattedMessage id="resumeDownloadCV" defaultMessage="Download CV" />
            <FontAwesomeIcon icon={faFileArrowDown} />
          </a>
        </div>
      </div>
    </section>
  );
};

export default Resume;
