import React from 'react';
import NotFound from '../pages/pages/notfound/index';

const Custom404 = () => {
    return <NotFound />;
    <h1>404 - Page Not Found</h1>;
};

Custom404.getLayout = function getLayout(page) {
    return page;
};

export default Custom404;
