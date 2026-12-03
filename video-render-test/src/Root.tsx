import React from 'react';
import {Composition} from 'remotion';
import {TestVideo} from './TestVideo';
import {PromoGulai} from './PromoGulai';
import {PromoSurr} from './PromoSurr';
import {ReadyToEat} from './ReadyToEat';
import {AdPolish} from './AdPolish';

export const Root: React.FC = () => (
  <>
    <Composition
      id="TestVideo"
      component={TestVideo}
      durationInFrames={150}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="PromoGulai"
      component={PromoGulai}
      durationInFrames={120}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="PromoSurr"
      component={PromoSurr}
      durationInFrames={180}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="AdPolish"
      component={AdPolish}
      durationInFrames={2141 + 180}
      fps={60}
      width={1080}
      height={1920}
    />
    <Composition
      id="ReadyToEat"
      component={ReadyToEat}
      durationInFrames={300}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);
