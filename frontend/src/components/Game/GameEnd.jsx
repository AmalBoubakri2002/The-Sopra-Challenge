import React, { useEffect, useState } from "react";
import Confetti from "react-confetti";

import podiumBg from "../../assets/classement_bg.svg";
import trophy from "../../assets/trophy.png";
import medalGold from "../../assets/medal_gold.png";
import medalSilver from "../../assets/medal_silver.png";
import medalBronze from "../../assets/medal_bronze.png";

export default function GameEnd({ ranking }) {
  const [winSize, setWinSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  useEffect(() => {
    const fn = () => setWinSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);

  useEffect(() => {
    const audio = new Audio("/sounds/victory.mp3");
    audio.volume = 0.5;
    audio.play().catch(() => {});
  }, []);

  if (!ranking) return null;

  const first = ranking[0];
  const second = ranking[1];
  const third = ranking[2];
  const others = ranking.slice(3);

  return (
    <>
      <style>{`
        .ge-wrap {
          position: fixed;
          inset: 0;
          display: flex;
          justify-content: center;
          align-items: center;
          overflow: hidden;
          font-family: 'Segoe UI', sans-serif;
        }

        .ge-bg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          z-index: 0;
        }

        .ge-list {
          position: relative;
          z-index: 2;
          width: min(90vw, 460px);
          display: flex;
          flex-direction: column;
          gap: clamp(10px, 2.5vh, 18px);
          max-height: 90vh;
          overflow-y: auto;
          scrollbar-width: none;
          padding: 4px;
        }

        .ge-list::-webkit-scrollbar { display: none; }

        .ge-row {
          display: grid;
          grid-template-columns: clamp(32px,8vw,46px) 1fr clamp(32px,8vw,46px);
          align-items: center;
          gap: clamp(6px, 2vw, 10px);
          width: 100%;
        }

        .ge-icon {
          width: clamp(32px, 8vw, 46px);
          height: clamp(32px, 8vw, 46px);
          object-fit: contain;
          justify-self: center;
        }

        .ge-rank {
          font-size: clamp(16px, 4vw, 22px);
          font-weight: bold;
          color: white;
          text-shadow: 1px 1px 4px rgba(0,0,0,0.7);
          text-align: center;
        }

        .ge-card {
          background: white;
          padding: clamp(10px, 2vh, 15px) clamp(8px, 2vw, 14px);
          font-size: clamp(15px, 4vw, 24px);
          font-weight: bold;
          border-radius: 6px;
          box-shadow: 5px 5px 0px #000;
          text-align: center;
          color: #000;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          width: 100%;
          box-sizing: border-box;
        }

        .ge-empty {
          width: clamp(32px, 8vw, 46px);
          height: clamp(32px, 8vw, 46px);
        }
      `}</style>

      <div className="ge-wrap">
        <Confetti width={winSize.width} height={winSize.height} recycle={false} />
        <img src={podiumBg} className="ge-bg" alt="" />

        <div className="ge-list">

          {first && (
            <div className="ge-row">
              <img src={medalGold} className="ge-icon" alt="Or" />
              <div className="ge-card">{first.name}</div>
              <img src={trophy} className="ge-icon" alt="Trophée" />
            </div>
          )}

          {second && (
            <div className="ge-row">
              <img src={medalSilver} className="ge-icon" alt="Argent" />
              <div className="ge-card">{second.name}</div>
              <div className="ge-empty" />
            </div>
          )}

          {third && (
            <div className="ge-row">
              <img src={medalBronze} className="ge-icon" alt="Bronze" />
              <div className="ge-card">{third.name}</div>
              <div className="ge-empty" />
            </div>
          )}

          {others.map((p, i) => (
            <div key={i} className="ge-row">
              <div className="ge-rank">{i + 4}</div>
              <div className="ge-card">{p?.name}</div>
              <div className="ge-empty" />
            </div>
          ))}

        </div>
      </div>
    </>
  );
}