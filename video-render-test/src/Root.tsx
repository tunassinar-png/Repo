import React from 'react';
import {Composition} from 'remotion';
import {TestVideo} from './TestVideo';
import {IklanGulai, IklanProps} from './IklanGulai';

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
    <Composition<Record<string, unknown>, IklanProps>
      id="IklanGulai"
      component={IklanGulai}
      durationInFrames={900}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{hasVo: false}}
    />
  </>
);
