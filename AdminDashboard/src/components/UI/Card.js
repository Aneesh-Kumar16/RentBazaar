import React from 'react';
import { clsx } from 'clsx';

const Card = ({ children, className = '', ...props }) => (
  <div className={clsx('card', className)} {...props}>
    {children}
  </div>
);

const CardHeader = ({ children, className = '' }) => (
  <div className={clsx('card-header', className)}>
    {children}
  </div>
);

const CardTitle = ({ children, className = '' }) => (
  <h3 className={clsx('card-title', className)}>
    {children}
  </h3>
);

const CardDescription = ({ children, className = '' }) => (
  <p className={clsx('card-description', className)}>
    {children}
  </p>
);

const CardContent = ({ children, className = '' }) => (
  <div className={clsx('card-content', className)}>
    {children}
  </div>
);

const CardFooter = ({ children, className = '' }) => (
  <div className={clsx('card-footer', className)}>
    {children}
  </div>
);

Card.Header = CardHeader;
Card.Title = CardTitle;
Card.Description = CardDescription;
Card.Content = CardContent;
Card.Footer = CardFooter;

export default Card;
